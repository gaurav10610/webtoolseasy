/**
 * Pure media planning, bitrate calculation, crop geometry, and subtitle
 * serialization utilities shared by the Media Studio UI and unit tests.
 */

export type AspectCropPreset = "original" | "16:9" | "9:16" | "1:1" | "4:5";

export type QualityPresetId =
  | "very-high"
  | "high"
  | "medium"
  | "low"
  | "very-low";

export interface TargetSizePlanInput {
  targetSizeMb: number;
  durationSeconds: number;
  sourceWidth: number;
  sourceHeight: number;
  hasAudio: boolean;
  keepAudio: boolean;
  maxDimensionOverride?: number;
  sourceFileSizeBytes?: number;
}

export interface TargetSizePlan {
  targetBytes: number;
  effectiveDurationSeconds: number;
  totalBitrateBps: number;
  videoBitrateBps: number;
  audioBitrateBps: number;
  recommendedMaxDimension: number | undefined;
  scaledWidth: number;
  scaledHeight: number;
  isTightBudget: boolean;
  warning: string | null;
}

export interface CropRectangle {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TranscriptSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}

/** Ensures pixel dimensions are even numbers >= minVal (required by H.264/AVC). */
export function toEvenDimension(value: number, minVal = 16): number {
  const rounded = Math.round(value);
  const even = rounded - (rounded % 2);
  return Math.max(minVal, even);
}

/**
 * Scales dimensions proportionally to fit inside `maxDimension` while keeping
 * both width and height even integers.
 */
export function fitDimensionsEven(
  srcWidth: number,
  srcHeight: number,
  maxDimension?: number,
): { width: number; height: number } {
  const safeW = Math.max(16, Math.round(srcWidth || 1280));
  const safeH = Math.max(16, Math.round(srcHeight || 720));

  if (!maxDimension || (safeW <= maxDimension && safeH <= maxDimension)) {
    return {
      width: toEvenDimension(safeW),
      height: toEvenDimension(safeH),
    };
  }

  const ratio = safeW / safeH;
  if (safeW >= safeH) {
    const width = toEvenDimension(maxDimension);
    const height = toEvenDimension(width / ratio);
    return { width, height };
  }

  const height = toEvenDimension(maxDimension);
  const width = toEvenDimension(height * ratio);
  return { width, height };
}

/**
 * Computes optimal video + audio bitrates and automatic resolution downscaling
 * so compressed output stays reliably under `targetSizeMb`.
 */
export function calculateTargetCompressionPlan(
  input: TargetSizePlanInput,
): TargetSizePlan {
  const targetMb = Math.max(0.5, input.targetSizeMb);
  const rawTargetBytes = Math.round(targetMb * 1024 * 1024);
  // Reserve 6% container/muxing overhead & rate-control overshoot safety margin
  const usableBytes = Math.round(rawTargetBytes * 0.94);
  const effectiveDuration = Math.max(0.5, input.durationSeconds);

  const budgetBitrateBps = Math.floor((usableBytes * 8) / effectiveDuration);
  const sourceTotalBps =
    input.sourceFileSizeBytes && input.sourceFileSizeBytes > 0
      ? Math.floor((input.sourceFileSizeBytes * 8) / effectiveDuration)
      : undefined;

  // Never target a higher bitrate than ~72% of source if file is already below target cap
  const alreadyUnderCap = Boolean(
    input.sourceFileSizeBytes && input.sourceFileSizeBytes <= rawTargetBytes * 0.96,
  );
  const totalBitrateBps =
    alreadyUnderCap && sourceTotalBps
      ? Math.min(budgetBitrateBps, Math.max(200_000, Math.round(sourceTotalBps * 0.68)))
      : budgetBitrateBps;
  const includeAudio = input.hasAudio && input.keepAudio;

  let audioBitrateBps = 0;
  if (includeAudio) {
    if (totalBitrateBps < 320_000) {
      audioBitrateBps = 48_000;
    } else if (totalBitrateBps < 650_000) {
      audioBitrateBps = 64_000;
    } else if (totalBitrateBps < 1_400_000) {
      audioBitrateBps = 96_000;
    } else {
      audioBitrateBps = 128_000;
    }
  }

  const rawVideoBps = totalBitrateBps - audioBitrateBps;
  const videoBitrateBps = Math.max(140_000, Math.min(28_000_000, rawVideoBps));

  let recommendedMaxDimension: number | undefined = input.maxDimensionOverride;
  if (!recommendedMaxDimension) {
    if (videoBitrateBps < 320_000) {
      recommendedMaxDimension = 480;
    } else if (videoBitrateBps < 950_000) {
      recommendedMaxDimension = 720;
    } else if (videoBitrateBps < 2_200_000) {
      recommendedMaxDimension = 1080;
    }
  }

  const { width: scaledWidth, height: scaledHeight } = fitDimensionsEven(
    input.sourceWidth,
    input.sourceHeight,
    recommendedMaxDimension,
  );

  const isTightBudget = rawVideoBps < 160_000;
  let warning: string | null = null;
  if (rawVideoBps < 140_000) {
    warning =
      "This clip is quite long for the selected target size. Consider trimming the clip length, muting audio, or choosing a slightly larger MB limit for crisp video.";
  } else if (alreadyUnderCap) {
    warning = `Source file is already under ${targetMb} MB — re-encoding ~30% smaller cleanly.`;
  } else if (videoBitrateBps < 350_000) {
    warning =
      "Tight bitrate budget detected — automatically scaling resolution down to protect frame clarity.";
  }

  return {
    targetBytes: rawTargetBytes,
    effectiveDurationSeconds: effectiveDuration,
    totalBitrateBps,
    videoBitrateBps,
    audioBitrateBps,
    recommendedMaxDimension,
    scaledWidth,
    scaledHeight,
    isTightBudget,
    warning,
  };
}

/**
 * Computes an even-pixel crop rectangle for standard social aspect ratios.
 * Returns `undefined` when `aspect === "original"`.
 */
export function computeAspectCropRect(
  sourceWidth: number,
  sourceHeight: number,
  aspect: AspectCropPreset,
  panX = 0.5,
  panY = 0.5,
): CropRectangle | undefined {
  if (aspect === "original" || sourceWidth <= 0 || sourceHeight <= 0) {
    return undefined;
  }

  const targetRatioMap: Record<Exclude<AspectCropPreset, "original">, number> = {
    "16:9": 16 / 9,
    "9:16": 9 / 16,
    "1:1": 1,
    "4:5": 4 / 5,
  };

  const targetRatio = targetRatioMap[aspect];
  const srcRatio = sourceWidth / sourceHeight;

  let cropW = sourceWidth;
  let cropH = sourceHeight;

  if (Math.abs(srcRatio - targetRatio) < 0.005) {
    return undefined;
  }

  if (srcRatio > targetRatio) {
    cropH = sourceHeight;
    cropW = Math.round(sourceHeight * targetRatio);
  } else {
    cropW = sourceWidth;
    cropH = Math.round(sourceWidth / targetRatio);
  }

  const evenW = Math.min(toEvenDimension(cropW), toEvenDimension(sourceWidth));
  const evenH = Math.min(toEvenDimension(cropH), toEvenDimension(sourceHeight));

  const clampedPanX = Math.max(0, Math.min(1, panX));
  const clampedPanY = Math.max(0, Math.min(1, panY));

  const maxLeft = Math.max(0, sourceWidth - evenW);
  const maxTop = Math.max(0, sourceHeight - evenH);

  const left = Math.round((maxLeft * clampedPanX) / 2) * 2;
  const top = Math.round((maxTop * clampedPanY) / 2) * 2;

  return {
    left: Math.min(maxLeft, Math.max(0, left)),
    top: Math.min(maxTop, Math.max(0, top)),
    width: evenW,
    height: evenH,
  };
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(1) : val.toFixed(2)} ${units[idx]}`;
}

export function formatTimeClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, "0");
}

function pad3(n: number): string {
  return String(Math.floor(n)).padStart(3, "0");
}

export function formatTimestampSrt(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.round(safe * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60) % 60;
  const hrs = Math.floor(totalSec / 3600);
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)},${pad3(ms)}`;
}

export function formatTimestampVtt(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.round(safe * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60) % 60;
  const hrs = Math.floor(totalSec / 3600);
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}.${pad3(ms)}`;
}

export function segmentsToSrt(segments: TranscriptSegment[]): string {
  return segments
    .filter((s) => s.text.trim().length > 0)
    .map(
      (seg, index) =>
        `${index + 1}\n${formatTimestampSrt(seg.start)} --> ${formatTimestampSrt(seg.end)}\n${seg.text.trim()}`,
    )
    .join("\n\n");
}

export function segmentsToVtt(segments: TranscriptSegment[]): string {
  const body = segments
    .filter((s) => s.text.trim().length > 0)
    .map(
      (seg, index) =>
        `${index + 1}\n${formatTimestampVtt(seg.start)} --> ${formatTimestampVtt(seg.end)}\n${seg.text.trim()}`,
    )
    .join("\n\n");
  return `WEBVTT\n\n${body}`;
}

export function segmentsToTxt(segments: TranscriptSegment[]): string {
  return segments
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join(" ");
}
