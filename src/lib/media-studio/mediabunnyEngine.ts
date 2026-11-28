/**
 * Client-side Mediabunny + WebCodecs hardware-accelerated media engine.
 * Runs 100% locally in the browser with zero cloud uploads.
 */

import {
  calculateTargetCompressionPlan,
  computeAspectCropRect,
  fitDimensionsEven,
  toEvenDimension,
  type AspectCropPreset,
  type QualityPresetId,
} from "./bitrate";
import type { GifFrameInput } from "./gifEncoder";
import type { AudioOutputFormat, VideoOutputFormat } from "./presets";

export interface ProbedMediaInfo {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  containerName: string;
  durationSeconds: number;
  hasVideo: boolean;
  videoCodec: string | null;
  canDecodeVideo: boolean;
  width: number;
  height: number;
  fps: number | null;
  videoBitrateBps: number | null;
  rotation: 0 | 90 | 180 | 270;
  hasAudio: boolean;
  audioCodec: string | null;
  canDecodeAudio: boolean;
  audioSampleRate: number | null;
  audioChannels: number | null;
}

export interface VideoProcessOptions {
  file: File;
  probed: ProbedMediaInfo;
  mode: "target-size" | "quality" | "trim-remux";
  targetSizeMb?: number;
  qualityPreset?: QualityPresetId;
  maxDimension?: number; // e.g., 1920, 1280, 854, 640 or undefined for original
  aspectRatio?: AspectCropPreset;
  cropPanX?: number;
  cropPanY?: number;
  rotate?: 0 | 90 | 180 | 270;
  flipHorizontal?: boolean;
  trimStart?: number;
  trimEnd?: number;
  muteAudio?: boolean;
  preferStreamCopy?: boolean;
  outputFormat?: VideoOutputFormat;
  onProgress?: (progress: number, statusText: string) => void;
  onCancelHandle?: (cancel: () => Promise<void>) => void;
}

export interface VideoProcessResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationSeconds: number;
  elapsedMs: number;
  usedStreamCopy: boolean;
  warning: string | null;
}

export interface AudioExtractResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  elapsedMs: number;
}

export interface ExtractedFrameResult {
  id: string;
  timestamp: number;
  blob: Blob;
  width: number;
  height: number;
  filename: string;
}

function stripExt(name: string): string {
  return name.replace(/\.[^/.]+$/, "") || "media";
}

function inferTrimDuration(
  duration: number,
  trimStart?: number,
  trimEnd?: number,
): number {
  const start = Math.max(0, trimStart ?? 0);
  const end =
    trimEnd !== undefined && trimEnd > start && trimEnd <= duration
      ? trimEnd
      : duration;
  return Math.max(0.5, end - start);
}

/**
 * Inspects container format, video/audio tracks, decode support, resolution,
 * rotation, and frame rate using Mediabunny's lazy BlobSource demuxer.
 */
export async function probeMediaFile(file: File): Promise<ProbedMediaInfo> {
  const { Input, ALL_FORMATS, BlobSource } = await import("mediabunny");
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(file),
  });

  try {
    const [format, durationSeconds, videoTrack, audioTrack] = await Promise.all([
      input.getFormat(),
      input.computeDuration(),
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ]);

    let width = 0;
    let height = 0;
    let videoCodec: string | null = null;
    let canDecodeVideo = false;
    let fps: number | null = null;
    let videoBitrateBps: number | null = null;
    let rotation: 0 | 90 | 180 | 270 = 0;

    if (videoTrack) {
      const [w, h, vc, canDec, rot, stats, fpsMetrics] = await Promise.all([
        videoTrack.getDisplayWidth(),
        videoTrack.getDisplayHeight(),
        videoTrack.getCodec(),
        videoTrack.canDecode(),
        videoTrack.getRotation(),
        videoTrack.computePacketStats(120).catch(() => null),
        videoTrack.computeFrameRateMetrics({ targetPacketCount: 120 }).catch(() => null),
      ]);
      width = w;
      height = h;
      videoCodec = vc;
      canDecodeVideo = canDec;
      rotation = rot;
      videoBitrateBps =
        stats && Number.isFinite(stats.averageBitrate)
          ? Math.round(stats.averageBitrate)
          : null;
      fps =
        fpsMetrics && Number.isFinite(fpsMetrics.bestGuessFrameRate)
          ? Math.round(fpsMetrics.bestGuessFrameRate * 100) / 100
          : stats && Number.isFinite(stats.averagePacketRate)
            ? Math.round(stats.averagePacketRate * 100) / 100
            : null;
    }

    let audioCodec: string | null = null;
    let canDecodeAudio = false;
    let audioSampleRate: number | null = null;
    let audioChannels: number | null = null;

    if (audioTrack) {
      const [ac, canDecAud, sr, ch] = await Promise.all([
        audioTrack.getCodec(),
        audioTrack.canDecode(),
        audioTrack.getSampleRate(),
        audioTrack.getNumberOfChannels(),
      ]);
      audioCodec = ac;
      canDecodeAudio = canDecAud;
      audioSampleRate = sr;
      audioChannels = ch;
    }

    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: file.type || format.mimeType,
      containerName: format.name,
      durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : 0,
      hasVideo: Boolean(videoTrack),
      videoCodec,
      canDecodeVideo,
      width,
      height,
      fps,
      videoBitrateBps,
      rotation,
      hasAudio: Boolean(audioTrack),
      audioCodec,
      canDecodeAudio,
      audioSampleRate,
      audioChannels,
    };
  } finally {
    input.dispose();
  }
}

/**
 * Compresses, trims, crops, rotates, flips, mutes, or converts video using
 * Mediabunny + WebCodecs hardware pipelines (or lossless stream copy when eligible).
 */
export async function processVideoWithMediabunny(
  opts: VideoProcessOptions,
): Promise<VideoProcessResult> {
  const startedAt = performance.now();
  const {
    Input,
    ALL_FORMATS,
    BlobSource,
    Output,
    BufferTarget,
    Mp4OutputFormat,
    WebMOutputFormat,
    MovOutputFormat,
    Conversion,
    Quality,
    getFirstEncodableVideoCodec,
    getFirstEncodableAudioCodec,
  } = await import("mediabunny");

  const outputFormatKey = opts.outputFormat ?? "mp4";
  const format =
    outputFormatKey === "webm"
      ? new WebMOutputFormat()
      : outputFormatKey === "mov"
        ? new MovOutputFormat({ fastStart: "in-memory" })
        : new Mp4OutputFormat({ fastStart: "in-memory" });

  const target = new BufferTarget();
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(opts.file),
  });

  try {
    const output = new Output({ format, target });
    const trimDuration = inferTrimDuration(
      opts.probed.durationSeconds || 10,
      opts.trimStart,
      opts.trimEnd,
    );

    const hasTrim =
      (opts.trimStart !== undefined && opts.trimStart > 0.01) ||
      (opts.trimEnd !== undefined &&
        opts.trimEnd > 0 &&
        opts.trimEnd < opts.probed.durationSeconds - 0.05);

    const rotateVal = opts.rotate ?? 0;
    const postRotWidth =
      rotateVal === 90 || rotateVal === 270
        ? opts.probed.height
        : opts.probed.width;
    const postRotHeight =
      rotateVal === 90 || rotateVal === 270
        ? opts.probed.width
        : opts.probed.height;

    const cropRect = computeAspectCropRect(
      postRotWidth,
      postRotHeight,
      opts.aspectRatio ?? "original",
      opts.cropPanX ?? 0.5,
      opts.cropPanY ?? 0.5,
    );

    const sourceAfterCropW = cropRect ? cropRect.width : postRotWidth;
    const sourceAfterCropH = cropRect ? cropRect.height : postRotHeight;

    let planWarning: string | null = null;
    let outW = toEvenDimension(sourceAfterCropW || 1280);
    let outH = toEvenDimension(sourceAfterCropH || 720);
    let videoQuality: InstanceType<typeof Quality> | undefined;
    let audioQuality: InstanceType<typeof Quality> | undefined;
    let forceTranscode = false;

    const hasGeometryChanges =
      Boolean(cropRect) ||
      rotateVal !== 0 ||
      Boolean(opts.flipHorizontal) ||
      Boolean(opts.maxDimension);

    if (opts.mode === "target-size" && opts.targetSizeMb) {
      const plan = calculateTargetCompressionPlan({
        targetSizeMb: opts.targetSizeMb,
        durationSeconds: trimDuration,
        sourceWidth: sourceAfterCropW || 1280,
        sourceHeight: sourceAfterCropH || 720,
        hasAudio: opts.probed.hasAudio,
        keepAudio: !opts.muteAudio,
        maxDimensionOverride: opts.maxDimension,
        sourceFileSizeBytes: opts.file.size,
      });

      planWarning = plan.warning;
      outW = plan.scaledWidth;
      outH = plan.scaledHeight;
      videoQuality = new Quality({
        bitrate: plan.videoBitrateBps,
        bitrateMode: "variable",
      });
      if (plan.audioBitrateBps > 0) {
        audioQuality = new Quality({ bitrate: plan.audioBitrateBps });
      }
      // Explicitly compress whenever user runs Target-Size compression
      forceTranscode = true;
    } else if (opts.mode === "quality") {
      const fitted = fitDimensionsEven(
        sourceAfterCropW || 1280,
        sourceAfterCropH || 720,
        opts.maxDimension,
      );
      outW = fitted.width;
      outH = fitted.height;
      videoQuality = new Quality({
        quality: opts.qualityPreset ?? "medium",
        preferBitrate: true,
      });
      audioQuality = new Quality({ bitrate: 128_000 });
      forceTranscode = hasGeometryChanges || opts.qualityPreset !== "very-high";
    } else {
      const fitted = fitDimensionsEven(
        sourceAfterCropW || 1280,
        sourceAfterCropH || 720,
        opts.maxDimension,
      );
      outW = fitted.width;
      outH = fitted.height;
      videoQuality = new Quality({ quality: "high" });
      audioQuality = new Quality({ bitrate: 160_000 });
      forceTranscode = hasGeometryChanges && !opts.preferStreamCopy;
    }

    const supportedVideoCodecs = format.getSupportedVideoCodecs();
    const preferredVideoOrder =
      outputFormatKey === "webm"
        ? (["vp9", "vp8", "av1"] as const)
        : (["avc", "vp9", "av1", "hevc", "vp8"] as const);
    const candidateVideoCodecs = preferredVideoOrder.filter((c) =>
      supportedVideoCodecs.includes(c),
    );
    const pickedVideoCodec = await getFirstEncodableVideoCodec(
      candidateVideoCodecs.length > 0 ? candidateVideoCodecs : supportedVideoCodecs,
      { width: outW, height: outH, quality: videoQuality },
    );

    const supportedAudioCodecs = format.getSupportedAudioCodecs();
    const preferredAudioOrder =
      outputFormatKey === "webm"
        ? (["opus", "vorbis"] as const)
        : (["aac", "opus"] as const);
    const candidateAudioCodecs = preferredAudioOrder.filter((c) =>
      supportedAudioCodecs.includes(c),
    );
    const pickedAudioCodec = !opts.muteAudio
      ? await getFirstEncodableAudioCodec(
          candidateAudioCodecs.length > 0
            ? candidateAudioCodecs
            : supportedAudioCodecs,
          { quality: audioQuality },
        )
      : null;

    const needsResize =
      outW !== sourceAfterCropW || outH !== sourceAfterCropH;

    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      trim: hasTrim
        ? {
            start: Math.max(0, opts.trimStart ?? 0),
            end:
              opts.trimEnd && opts.trimEnd > (opts.trimStart ?? 0)
                ? opts.trimEnd
                : undefined,
          }
        : undefined,
      copy:
        opts.preferStreamCopy && !forceTranscode
          ? { mode: "preferred" }
          : forceTranscode
            ? false
            : { mode: "preferred" },
      showWarnings: false,
      video: {
        codec: pickedVideoCodec ?? undefined,
        quality: videoQuality,
        forceTranscode,
        width: needsResize ? outW : undefined,
        height: needsResize ? outH : undefined,
        fit: needsResize ? "contain" : undefined,
        rotate: rotateVal !== 0 ? rotateVal : undefined,
        flip: opts.flipHorizontal || undefined,
        crop: cropRect,
        allowTransformationMetadata: rotateVal === 0 && !opts.flipHorizontal,
      },
      audio: opts.muteAudio
        ? { discard: true }
        : {
            codec: pickedAudioCodec ?? undefined,
            quality: audioQuality,
          },
    });

    if (!conversion.isValid) {
      const reasons = conversion.discardedTracks
        .map((d) => `${d.track.type}: ${d.reason}`)
        .join(", ");
      throw new Error(
        `This browser cannot convert the selected track combination (${reasons || "unsupported codec"}).`,
      );
    }

    opts.onCancelHandle?.(() => conversion.cancel());

    let encodedAnyVideoPacket = false;
    conversion.onProgress = (p) => {
      opts.onProgress?.(
        p,
        p >= 0.99
          ? "Finalizing Fast-Start media container..."
          : `Encoding frames via WebCodecs (${Math.round(p * 100)}%)...`,
      );
    };

    if (conversion.utilizedTracks.length > 0) {
      encodedAnyVideoPacket = forceTranscode;
    }

    await conversion.execute();

    if (!target.buffer) {
      throw new Error("Conversion produced an empty output buffer.");
    }

    const blob = new Blob([target.buffer], { type: format.mimeType });
    const extension = format.fileExtension.replace(/^\./, "");
    const suffix =
      opts.mode === "target-size" && opts.targetSizeMb
        ? `${opts.targetSizeMb}mb`
        : "studio";

    return {
      blob,
      filename: `${stripExt(opts.file.name)}-${suffix}.${extension}`,
      mimeType: format.mimeType,
      extension,
      sizeBytes: blob.size,
      width: outW,
      height: outH,
      durationSeconds: trimDuration,
      elapsedMs: Math.round(performance.now() - startedAt),
      usedStreamCopy: !encodedAnyVideoPacket && !forceTranscode && !hasGeometryChanges,
      warning: planWarning,
    };
  } finally {
    input.dispose();
  }
}

/**
 * Decodes and mixes audio track(s) down to a mono 16 kHz Float32Array PCM buffer
 * ready for local Whisper inference.
 */
export async function extractAudioMono16kForWhisper(params: {
  file: File;
  trimStart?: number;
  trimEnd?: number;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<{ pcm16k: Float32Array; durationSeconds: number }> {
  const { Input, ALL_FORMATS, BlobSource, AudioBufferSink } = await import(
    "mediabunny"
  );

  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(params.file),
  });

  try {
    const audioTrack = await input.getPrimaryAudioTrack();
    if (!audioTrack) {
      throw new Error("No audio track found inside this media file.");
    }

    const totalDuration = await input.computeDuration();
    const start = Math.max(0, params.trimStart ?? 0);
    const end =
      params.trimEnd && params.trimEnd > start && params.trimEnd <= totalDuration
        ? params.trimEnd
        : totalDuration;
    const clipDuration = Math.max(0.2, end - start);

    const sampleRate = await audioTrack.getSampleRate();
    const sink = new AudioBufferSink(audioTrack);

    params.onProgress?.(0.15, "Decoding local audio track...");
    const chunks: Float32Array[] = [];
    let collectedFrames = 0;

    for await (const wrapped of sink.buffers(start, end)) {
      const buf = wrapped.buffer;
      const mono = new Float32Array(buf.length);
      const chCount = buf.numberOfChannels;
      for (let ch = 0; ch < chCount; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < buf.length; i++) {
          mono[i] += data[i] / chCount;
        }
      }
      chunks.push(mono);
      collectedFrames += mono.length;
      const estimatedTotal = Math.max(1, clipDuration * sampleRate);
      params.onProgress?.(
        Math.min(0.8, 0.15 + (collectedFrames / estimatedTotal) * 0.65),
        "Decoding local audio samples...",
      );
    }

    if (collectedFrames === 0) {
      throw new Error("Audio track contained zero decodable audio frames.");
    }

    const merged = new Float32Array(collectedFrames);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    params.onProgress?.(0.88, "Resampling to 16 kHz mono for Whisper AI...");

    if (sampleRate === 16000) {
      params.onProgress?.(1, "Audio ready for transcription");
      return { pcm16k: merged, durationSeconds: merged.length / 16000 };
    }

    const targetFrames = Math.max(
      1,
      Math.round((merged.length / sampleRate) * 16000),
    );
    const offlineCtx = new OfflineAudioContext(1, targetFrames, 16000);
    const srcBuffer = offlineCtx.createBuffer(1, merged.length, sampleRate);
    srcBuffer.copyToChannel(merged, 0);
    const sourceNode = offlineCtx.createBufferSource();
    sourceNode.buffer = srcBuffer;
    sourceNode.connect(offlineCtx.destination);
    sourceNode.start(0);
    const rendered = await offlineCtx.startRendering();
    const pcm16k = new Float32Array(rendered.getChannelData(0));

    params.onProgress?.(1, "Audio ready for transcription");
    return {
      pcm16k,
      durationSeconds: pcm16k.length / 16000,
    };
  } finally {
    input.dispose();
  }
}

async function encodeWithLameJsMp3(params: {
  file: File;
  trimStart?: number;
  trimEnd?: number;
  bitrateKbps?: number;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<Blob> {
  const { Input, ALL_FORMATS, BlobSource, AudioBufferSink } = await import(
    "mediabunny"
  );
  const { Mp3Encoder } = await import("@breezystack/lamejs");

  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(params.file),
  });

  try {
    const audioTrack = await input.getPrimaryAudioTrack();
    if (!audioTrack) {
      throw new Error("No audio track found inside this file.");
    }

    const duration = await input.computeDuration();
    const start = Math.max(0, params.trimStart ?? 0);
    const end =
      params.trimEnd && params.trimEnd > start ? params.trimEnd : duration;
    const sampleRate = await audioTrack.getSampleRate();
    const channels = Math.min(2, Math.max(1, await audioTrack.getNumberOfChannels()));

    const encoder = new Mp3Encoder(channels, sampleRate, params.bitrateKbps ?? 192);
    const mp3Parts: ArrayBuffer[] = [];
    const sink = new AudioBufferSink(audioTrack);

    const toInt16 = (f32: Float32Array): Int16Array => {
      const out = new Int16Array(f32.length);
      for (let i = 0; i < f32.length; i++) {
        const s = Math.max(-1, Math.min(1, f32[i]));
        out[i] = s < 0 ? s * 32768 : s * 32767;
      }
      return out;
    };

    const pushBytes = (arr: Uint8Array) => {
      if (arr.byteLength > 0) {
        const copy = new Uint8Array(new ArrayBuffer(arr.byteLength));
        copy.set(arr);
        mp3Parts.push(copy.buffer);
      }
    };

    for await (const wrapped of sink.buffers(start, end)) {
      const buf = wrapped.buffer;
      const left = toInt16(buf.getChannelData(0));
      const right =
        channels === 2 && buf.numberOfChannels >= 2
          ? toInt16(buf.getChannelData(1))
          : channels === 2
            ? left
            : undefined;
      const chunk = encoder.encodeBuffer(left, right);
      pushBytes(chunk);
      const frac = duration > start ? (wrapped.timestamp - start) / Math.max(0.1, end - start) : 0.5;
      params.onProgress?.(Math.min(0.95, Math.max(0.05, frac)), "Encoding MP3...");
    }

    pushBytes(encoder.flush());
    params.onProgress?.(1, "MP3 complete");
    return new Blob(mp3Parts, { type: "audio/mpeg" });
  } finally {
    input.dispose();
  }
}

/**
 * Extracts audio track from any video or audio file into WAV, MP3, M4A, or Opus.
 */
export async function extractAudioFile(params: {
  file: File;
  outputFormat: AudioOutputFormat;
  trimStart?: number;
  trimEnd?: number;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<AudioExtractResult> {
  const startedAt = performance.now();
  const baseName = stripExt(params.file.name);

  if (params.outputFormat === "mp3") {
    const { canEncodeAudio } = await import("mediabunny");
    const nativeMp3Supported = await canEncodeAudio("mp3").catch(() => false);
    if (!nativeMp3Supported) {
      const mp3Blob = await encodeWithLameJsMp3({
        file: params.file,
        trimStart: params.trimStart,
        trimEnd: params.trimEnd,
        bitrateKbps: 192,
        onProgress: params.onProgress,
      });
      return {
        blob: mp3Blob,
        filename: `${baseName}-audio.mp3`,
        mimeType: "audio/mpeg",
        extension: "mp3",
        sizeBytes: mp3Blob.size,
        elapsedMs: Math.round(performance.now() - startedAt),
      };
    }
  }

  const {
    Input,
    ALL_FORMATS,
    BlobSource,
    Output,
    BufferTarget,
    WavOutputFormat,
    Mp3OutputFormat,
    Mp4OutputFormat,
    WebMOutputFormat,
    Conversion,
    Quality,
  } = await import("mediabunny");

  const format =
    params.outputFormat === "wav"
      ? new WavOutputFormat()
      : params.outputFormat === "mp3"
        ? new Mp3OutputFormat()
        : params.outputFormat === "opus"
          ? new WebMOutputFormat()
          : new Mp4OutputFormat({ fastStart: "in-memory" });

  const target = new BufferTarget();
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(params.file),
  });

  try {
    const duration = await input.computeDuration();
    const hasTrim =
      (params.trimStart !== undefined && params.trimStart > 0.01) ||
      (params.trimEnd !== undefined &&
        params.trimEnd > 0 &&
        params.trimEnd < duration - 0.05);

    const output = new Output({ format, target });
    const codec =
      params.outputFormat === "wav"
        ? "pcm-s16"
        : params.outputFormat === "mp3"
          ? "mp3"
          : params.outputFormat === "opus"
            ? "opus"
            : "aac";

    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      trim: hasTrim
        ? {
            start: Math.max(0, params.trimStart ?? 0),
            end:
              params.trimEnd && params.trimEnd > (params.trimStart ?? 0)
                ? params.trimEnd
                : undefined,
          }
        : undefined,
      showWarnings: false,
      video: { discard: true },
      audio: {
        codec,
        quality:
          codec === "pcm-s16" ? undefined : new Quality({ bitrate: 192_000 }),
      },
    });

    if (!conversion.isValid) {
      throw new Error("Could not extract an audio track from this file.");
    }

    conversion.onProgress = (p) => {
      params.onProgress?.(
        p,
        `Extracting ${params.outputFormat.toUpperCase()} (${Math.round(p * 100)}%)...`,
      );
    };

    await conversion.execute();
    if (!target.buffer) {
      throw new Error("Audio extraction generated an empty buffer.");
    }

    const ext =
      params.outputFormat === "m4a"
        ? "m4a"
        : params.outputFormat === "opus"
          ? "webm"
          : params.outputFormat;
    const mime =
      params.outputFormat === "m4a" ? "audio/mp4" : format.mimeType;

    const blob = new Blob([target.buffer], { type: mime });
    return {
      blob,
      filename: `${baseName}-audio.${ext}`,
      mimeType: mime,
      extension: ext,
      sizeBytes: blob.size,
      elapsedMs: Math.round(performance.now() - startedAt),
    };
  } finally {
    input.dispose();
  }
}

/**
 * Generates an animated looping GIF from a trimmed video range.
 */
export async function createGifFromVideo(params: {
  file: File;
  trimStart: number;
  trimEnd: number;
  fps: number;
  maxWidth: number;
  aspectRatio?: AspectCropPreset;
  onProgress?: (progress: number, statusText: string) => void;
}): Promise<{ blob: Blob; filename: string; width: number; height: number; frameCount: number }> {
  const { Input, ALL_FORMATS, BlobSource, CanvasSink } = await import(
    "mediabunny"
  );

  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(params.file),
  });

  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) {
      throw new Error("No video track found to create a GIF.");
    }

    const totalDuration = await input.computeDuration();
    const start = Math.max(0, params.trimStart);
    const rawEnd =
      params.trimEnd > start ? Math.min(totalDuration, params.trimEnd) : totalDuration;
    // Cap GIF length to 15s to prevent multi-hundred-MB GIF allocations
    const end = Math.min(rawEnd, start + 15);
    const span = Math.max(0.2, end - start);

    const srcW = await videoTrack.getDisplayWidth();
    const srcH = await videoTrack.getDisplayHeight();
    const cropRect = computeAspectCropRect(
      srcW,
      srcH,
      params.aspectRatio ?? "original",
    );
    const effectiveW = cropRect ? cropRect.width : srcW;
    const effectiveH = cropRect ? cropRect.height : srcH;

    const scaled = fitDimensionsEven(effectiveW, effectiveH, params.maxWidth);
    const safeFps = Math.max(4, Math.min(20, params.fps));
    const timestamps: number[] = [];
    const step = 1 / safeFps;
    for (let t = start; t < end; t += step) {
      timestamps.push(t);
    }
    if (timestamps.length === 0) {
      timestamps.push(start);
    }

    const sink = new CanvasSink(videoTrack, {
      width: scaled.width,
      height: scaled.height,
      fit: "contain",
      crop: cropRect,
    });

    const scratchCanvas = document.createElement("canvas");
    scratchCanvas.width = scaled.width;
    scratchCanvas.height = scaled.height;
    const ctx = scratchCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable for GIF rendering.");
    }

    const frames: GifFrameInput[] = [];
    const delayCs = Math.round(100 / safeFps);
    let decodedCount = 0;

    for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
      if (!wrapped) continue;
      ctx.clearRect(0, 0, scaled.width, scaled.height);
      ctx.drawImage(wrapped.canvas, 0, 0, scaled.width, scaled.height);
      const imageData = ctx.getImageData(0, 0, scaled.width, scaled.height);
      frames.push({
        rgba: imageData.data,
        width: scaled.width,
        height: scaled.height,
        delayCs,
      });
      decodedCount++;
      params.onProgress?.(
        Math.min(0.5, (decodedCount / timestamps.length) * 0.5),
        `Capturing GIF frame ${decodedCount} / ${timestamps.length}...`,
      );
    }

    if (frames.length === 0) {
      throw new Error("Could not decode frames for GIF conversion.");
    }

    const { encodeAnimatedGif } = await import("./gifEncoder");
    const gifBytes = await encodeAnimatedGif(frames, (p) => {
      params.onProgress?.(
        0.5 + p * 0.5,
        `Encoding GIF palette (${Math.round(p * 100)}%)...`,
      );
    });

    const exactBytes = new Uint8Array(new ArrayBuffer(gifBytes.byteLength));
    exactBytes.set(gifBytes);
    const blob = new Blob([exactBytes], { type: "image/gif" });
    return {
      blob,
      filename: `${stripExt(params.file.name)}-clip-${Math.round(span)}s.gif`,
      width: scaled.width,
      height: scaled.height,
      frameCount: frames.length,
    };
  } finally {
    input.dispose();
  }
}

/**
 * Extracts evenly spaced high-resolution PNG or JPEG stills from a video.
 */
export async function extractFrameStills(params: {
  file: File;
  timestamps: number[];
  format: "image/png" | "image/jpeg";
}): Promise<ExtractedFrameResult[]> {
  const { Input, ALL_FORMATS, BlobSource, CanvasSink } = await import(
    "mediabunny"
  );

  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(params.file),
  });

  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) {
      throw new Error("No video track found to capture stills.");
    }

    const sorted = [...params.timestamps].sort((a, b) => a - b);
    const sink = new CanvasSink(videoTrack);
    const results: ExtractedFrameResult[] = [];
    const ext = params.format === "image/png" ? "png" : "jpg";
    const base = stripExt(params.file.name);

    let index = 0;
    for await (const wrapped of sink.canvasesAtTimestamps(sorted)) {
      const ts = sorted[index] ?? 0;
      index++;
      if (!wrapped) continue;

      const c = document.createElement("canvas");
      c.width = wrapped.canvas.width;
      c.height = wrapped.canvas.height;
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      ctx.drawImage(wrapped.canvas, 0, 0);

      const blob = await new Promise<Blob | null>((resolve) =>
        c.toBlob((b) => resolve(b), params.format, 0.92),
      );
      if (!blob) continue;

      results.push({
        id: `frame_${index}_${ts.toFixed(2)}`,
        timestamp: ts,
        blob,
        width: c.width,
        height: c.height,
        filename: `${base}-frame-${ts.toFixed(2)}s.${ext}`,
      });
    }

    return results;
  } finally {
    input.dispose();
  }
}

/**
 * Generates a crisp 4-second 640x360 animated video with stereo harmonic tone
 * directly via Mediabunny CanvasSource + AudioBufferSource so users can test
 * compression, trimming, cropping, GIFs, and audio extraction with one click.
 */
export async function generateSampleTestVideo(): Promise<File> {
  const {
    Output,
    BufferTarget,
    Mp4OutputFormat,
    WebMOutputFormat,
    CanvasSource,
    AudioBufferSource,
    Quality,
    getFirstEncodableVideoCodec,
    getFirstEncodableAudioCodec,
  } = await import("mediabunny");

  const width = 640;
  const height = 360;
  const fps = 24;
  const durationSeconds = 4;
  const totalFrames = fps * durationSeconds;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  const videoCodec = await getFirstEncodableVideoCodec(["avc", "vp9", "vp8"]);
  const useWebM = videoCodec === "vp9" || videoCodec === "vp8";
  const format = useWebM
    ? new WebMOutputFormat()
    : new Mp4OutputFormat({ fastStart: "in-memory" });

  const supportedVideo = format.getSupportedVideoCodecs();
  const pickedVideo = await getFirstEncodableVideoCodec(supportedVideo, {
    width,
    height,
  });
  if (!pickedVideo) {
    throw new Error("No WebCodecs video encoder available in this browser.");
  }

  const supportedAudio = format.getSupportedAudioCodecs();
  const pickedAudio = await getFirstEncodableAudioCodec(supportedAudio);

  const target = new BufferTarget();
  const output = new Output({ format, target });

  const canvasSource = new CanvasSource(canvas, {
    codec: pickedVideo,
    quality: new Quality({ bitrate: 2_600_000 }),
  });
  output.addVideoTrack(canvasSource);

  let audioSource: InstanceType<typeof AudioBufferSource> | null = null;
  if (pickedAudio) {
    audioSource = new AudioBufferSource({
      codec: pickedAudio,
      quality: new Quality({ bitrate: 128_000 }),
    });
    output.addAudioTrack(audioSource);
  }

  await output.start();

  if (audioSource) {
    const sampleRate = 44100;
    const totalSamples = sampleRate * durationSeconds;
    const audioBuf = new AudioBuffer({
      length: totalSamples,
      numberOfChannels: 1,
      sampleRate,
    });
    const channel = audioBuf.getChannelData(0);
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.min(1, t * 8) * Math.min(1, (durationSeconds - t) * 8);
      const tone =
        Math.sin(2 * Math.PI * 220 * t) * 0.18 +
        Math.sin(2 * Math.PI * 330 * t) * 0.12 +
        Math.sin(2 * Math.PI * 440 * t) * 0.08;
      channel[i] = tone * env;
    }
    await audioSource.add(audioBuf);
    audioSource.close();
  }

  for (let frame = 0; frame < totalFrames; frame++) {
    const progress = frame / totalFrames;
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, `hsl(${Math.round(215 + progress * 90)}, 75%, 18%)`);
    grad.addColorStop(1, `hsl(${Math.round(260 + progress * 80)}, 70%, 10%)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Moving accent spheres
    const cx = width * (0.2 + 0.6 * Math.sin(progress * Math.PI));
    const cy = height * (0.5 + 0.18 * Math.cos(progress * Math.PI * 3));
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(59, 130, 246, 0.85)";
    ctx.fill();

    // Animated waveform bars
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    for (let b = 0; b < 24; b++) {
      const barH = 16 + 44 * Math.abs(Math.sin(progress * 10 + b * 0.45));
      ctx.fillRect(60 + b * 22, height - 36 - barH, 12, barH);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText("WebToolsEasy Media Studio", 44, 66);
    ctx.font = "16px monospace";
    ctx.fillStyle = "#93c5fd";
    ctx.fillText(
      `Zero-Upload WebCodecs Sample • Frame ${frame + 1}/${totalFrames} • ${(frame / fps).toFixed(2)}s`,
      44,
      98,
    );

    await canvasSource.add(frame / fps, 1 / fps);
  }

  canvasSource.close();
  await output.finalize();

  if (!target.buffer) {
    throw new Error("Sample generator returned an empty media buffer.");
  }

  const ext = format.fileExtension.replace(/^\./, "");
  return new File([target.buffer], `webtoolseasy-sample.${ext}`, {
    type: format.mimeType,
  });
}
