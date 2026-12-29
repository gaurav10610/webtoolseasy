/**
 * Pure canvas overlay renderer for:
 * 1. PII Blur / Pixelate redaction rectangles (API keys, emails, tokens)
 * 2. Burned-in animated Whisper captions (3 clean styles, zero watermarks)
 */

import type { TranscriptSegment } from "./bitrate";

export type RedactionMode = "pixelate" | "blur" | "solid";

export interface RedactionBox {
  id: string;
  /** Normalized 0..1 coordinates relative to frame width/height */
  x: number;
  y: number;
  w: number;
  h: number;
  mode: RedactionMode;
}

export type CaptionStyleId = "bold-pill" | "minimal-shadow" | "neon-accent";

export interface BurnInOptions {
  captionStyle: CaptionStyleId;
  captionEnabled: boolean;
  redactionBoxes: RedactionBox[];
  fontScale?: number;
}

export function findActiveCaption(
  segments: TranscriptSegment[],
  timeSeconds: number,
): TranscriptSegment | null {
  for (const seg of segments) {
    if (timeSeconds >= seg.start && timeSeconds <= seg.end && seg.text.trim()) {
      return seg;
    }
  }
  return null;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

export function applyRedactionBoxes(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLCanvasElement,
  boxes: RedactionBox[],
  width: number,
  height: number,
): void {
  if (boxes.length === 0) return;

  for (const box of boxes) {
    const rx = Math.max(0, Math.round(box.x * width));
    const ry = Math.max(0, Math.round(box.y * height));
    const rw = Math.max(4, Math.min(width - rx, Math.round(box.w * width)));
    const rh = Math.max(4, Math.min(height - ry, Math.round(box.h * height)));

    if (box.mode === "solid") {
      ctx.save();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(rx, ry, rw, rh);
      ctx.restore();
      continue;
    }

    if (box.mode === "blur") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.clip();
      ctx.filter = "blur(14px)";
      ctx.drawImage(source, 0, 0, width, height);
      ctx.filter = "none";
      ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
      ctx.fillRect(rx, ry, rw, rh);
      ctx.restore();
      continue;
    }

    // Default: crisp pixelate mosaic (works in every browser including Safari)
    const block = Math.max(8, Math.round(Math.min(rw, rh) / 6));
    const tinyW = Math.max(2, Math.floor(rw / block));
    const tinyH = Math.max(2, Math.floor(rh / block));
    const scratch = document.createElement("canvas");
    scratch.width = tinyW;
    scratch.height = tinyH;
    const sctx = scratch.getContext("2d");
    if (!sctx) continue;

    // Sample directly from the main canvas region we already drew
    sctx.drawImage(ctx.canvas, rx, ry, rw, rh, 0, 0, tinyW, tinyH);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scratch, 0, 0, tinyW, tinyH, rx, ry, rw, rh);
    ctx.imageSmoothingEnabled = true;
    ctx.restore();
  }
}

export function drawCaptionOverlay(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  style: CaptionStyleId,
  fontScale = 1,
): void {
  const clean = text.trim();
  if (!clean) return;

  const fontSize = Math.max(16, Math.round(Math.min(width, height) * 0.048 * fontScale));
  ctx.save();
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const maxLineW = width * 0.84;
  const lines = wrapTextLines(ctx, clean, maxLineW);
  const lineH = fontSize * 1.28;
  const blockH = lines.length * lineH;
  const bottomMargin = Math.max(24, Math.round(height * 0.08));
  const startY = height - bottomMargin - blockH / 2;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const cy = startY + (i - (lines.length - 1) / 2) * lineH;
    const textW = ctx.measureText(line).width;

    if (style === "bold-pill") {
      const padX = fontSize * 0.55;
      const padY = fontSize * 0.25;
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      ctx.beginPath();
      ctx.roundRect(
        width / 2 - textW / 2 - padX,
        cy - fontSize / 2 - padY,
        textW + padX * 2,
        fontSize + padY * 2,
        Math.round(fontSize * 0.35),
      );
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line, width / 2, cy);
    } else if (style === "neon-accent") {
      ctx.fillStyle = "rgba(37, 99, 235, 0.92)";
      const padX = fontSize * 0.45;
      const padY = fontSize * 0.2;
      ctx.beginPath();
      ctx.roundRect(
        width / 2 - textW / 2 - padX,
        cy - fontSize / 2 - padY,
        textW + padX * 2,
        fontSize + padY * 2,
        Math.round(fontSize * 0.22),
      );
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.fillText(line, width / 2, cy);
    } else {
      // minimal-shadow
      ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.14));
      ctx.strokeStyle = "rgba(0, 0, 0, 0.88)";
      ctx.lineJoin = "round";
      ctx.strokeText(line, width / 2, cy);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line, width / 2, cy);
    }
  }

  ctx.restore();
}

/**
 * Renders a video file with burned-in Whisper captions and/or PII redaction
 * rectangles directly in the browser using Canvas + MediaRecorder (zero uploads).
 */
export async function exportVideoWithOverlays(params: {
  sourceUrl: string;
  segments: TranscriptSegment[];
  options: BurnInOptions;
  onProgress?: (fraction: number) => void;
}): Promise<{ blob: Blob; extension: string; mimeType: string }> {
  const video = document.createElement("video");
  video.src = params.sourceUrl;
  video.crossOrigin = "anonymous";
  video.playsInline = true;
  video.muted = false;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Could not load video for overlay export."));
  });

  const width = Math.max(2, video.videoWidth - (video.videoWidth % 2));
  const height = Math.max(2, video.videoHeight - (video.videoHeight % 2));
  const duration = Math.max(0.1, video.duration || 1);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  const canvasStream = canvas.captureStream(30);
  // Capture audio track from the hidden video element when supported
  const vidWithCapture = video as HTMLVideoElement & {
    captureStream?: () => MediaStream;
    mozCaptureStream?: () => MediaStream;
  };
  const mediaStream =
    typeof vidWithCapture.captureStream === "function"
      ? vidWithCapture.captureStream()
      : typeof vidWithCapture.mozCaptureStream === "function"
        ? vidWithCapture.mozCaptureStream()
        : null;

  if (mediaStream) {
    for (const track of mediaStream.getAudioTracks()) {
      canvasStream.addTrack(track);
    }
  }

  const mimeCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  const chosenMime =
    mimeCandidates.find((m) =>
      typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m),
    ) || "";

  if (!chosenMime) {
    throw new Error("MediaRecorder video export is not supported in this browser.");
  }

  const recorder = new MediaRecorder(canvasStream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 3_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: chosenMime }));
    recorder.onerror = () => reject(new Error("Overlay recording failed."));
  });

  let rafId = 0;
  const drawFrame = () => {
    ctx.drawImage(video, 0, 0, width, height);
    applyRedactionBoxes(ctx, video, params.options.redactionBoxes, width, height);
    if (params.options.captionEnabled) {
      const seg = findActiveCaption(params.segments, video.currentTime);
      if (seg) {
        drawCaptionOverlay(
          ctx,
          seg.text,
          width,
          height,
          params.options.captionStyle,
          params.options.fontScale ?? 1,
        );
      }
    }
    params.onProgress?.(Math.min(0.99, video.currentTime / duration));
    if (!video.paused && !video.ended) {
      rafId = requestAnimationFrame(drawFrame);
    }
  };

  video.currentTime = 0;
  recorder.start(250);
  await video.play();
  drawFrame();

  await new Promise<void>((resolve) => {
    video.onended = () => resolve();
  });

  cancelAnimationFrame(rafId);
  // Draw final frame once more
  ctx.drawImage(video, 0, 0, width, height);
  applyRedactionBoxes(ctx, video, params.options.redactionBoxes, width, height);
  recorder.stop();
  params.onProgress?.(1);

  const blob = await stopPromise;
  for (const t of canvasStream.getTracks()) t.stop();
  video.removeAttribute("src");
  video.load();

  const isMp4 = chosenMime.includes("mp4");
  return {
    blob,
    extension: isMp4 ? "mp4" : "webm",
    mimeType: chosenMime,
  };
}
