"use client";

import "@/styles/media-studio.css";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  calculateTargetCompressionPlan,
  formatBytesCompact,
  formatTimeClock,
  segmentsToSrt,
  segmentsToTxt,
  segmentsToVtt,
  type AspectCropPreset,
  type QualityPresetId,
  type TranscriptSegment,
} from "@/lib/media-studio/bitrate";
import {
  PLATFORM_SIZE_PRESETS,
  type AudioOutputFormat,
  type MediaSeoPreset,
  type StudioTabId,
  type VideoOutputFormat,
} from "@/lib/media-studio/presets";
import {
  createGifFromVideo,
  extractAudioFile,
  extractAudioMono16kForWhisper,
  extractFrameStills,
  generateSampleTestVideo,
  probeMediaFile,
  processVideoWithMediabunny,
  type AudioExtractResult,
  type ExtractedFrameResult,
  type ProbedMediaInfo,
  type VideoProcessResult,
} from "@/lib/media-studio/mediabunnyEngine";
import {
  runLocalWhisperTranscription,
  WHISPER_MODEL_OPTIONS,
  type WhisperModelId,
} from "@/lib/media-studio/whisperClient";
import {
  encryptBlobToWtePackage,
  fetchShareCapabilities,
  uploadEncryptedShareToCloud,
  type CloudShareResult,
  type ShareCapabilities,
} from "@/lib/share/cryptoShare";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { QualityProofCard } from "./QualityProofCard";
import { StudioEnhancePanel } from "./StudioEnhancePanel";

interface MediaStudioWorkspaceProps {
  preset?: MediaSeoPreset;
  activeTab: StudioTabId;
  onTabChange: (tab: StudioTabId) => void;
  initialFile?: File | null;
  initialSampleNonce?: number;
}

type ShareArtifact = {
  blob: Blob;
  filename: string;
  mimeType: string;
};

export default function MediaStudioWorkspace({
  preset,
  activeTab,
  onTabChange,
  initialFile,
  initialSampleNonce,
}: MediaStudioWorkspaceProps) {
  const setActiveTab = onTabChange;

  // Loaded source state
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [probed, setProbed] = useState<ProbedMediaInfo | null>(null);
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [probeError, setProbeError] = useState<string>("");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Compression controls
  const [compressMode, setCompressMode] = useState<"target-size" | "quality">(
    "target-size",
  );
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>(
    preset?.defaultPlatformId ?? "discord",
  );
  const [targetMb, setTargetMb] = useState<number>(preset?.targetSizeMb ?? 19);
  const [qualityPreset, setQualityPreset] =
    useState<QualityPresetId>("medium");
  const [maxDimension, setMaxDimension] = useState<number>(0); // 0 = auto / original
  const [outputVideoFormat, setOutputVideoFormat] =
    useState<VideoOutputFormat>(preset?.defaultVideoFormat ?? "mp4");
  const [muteAudio, setMuteAudio] = useState<boolean>(
    preset?.defaultMuteAudio ?? false,
  );

  // Trim, Crop & Edit controls
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [currentPlayTime, setCurrentPlayTime] = useState<number>(0);
  const [aspectRatio, setAspectRatio] = useState<AspectCropPreset>(
    preset?.defaultAspectRatio ?? "original",
  );
  const [cropPanX, setCropPanX] = useState<number>(0.5);
  const [cropPanY, setCropPanY] = useState<number>(0.5);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(0);
  const [flipHorizontal, setFlipHorizontal] = useState<boolean>(false);
  const [preferStreamCopy, setPreferStreamCopy] = useState<boolean>(
    preset?.defaultCopyMode ?? true,
  );

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [processError, setProcessError] = useState<string>("");
  const cancelFnRef = useRef<(() => Promise<void>) | null>(null);

  // Video output result
  const [videoResult, setVideoResult] = useState<VideoProcessResult | null>(
    null,
  );
  const [videoResultUrl, setVideoResultUrl] = useState<string>("");
  const [compareView, setCompareView] = useState<"output" | "side-by-side">(
    "side-by-side",
  );

  // Audio & Whisper AI state
  const [audioFormat, setAudioFormat] = useState<AudioOutputFormat>(
    preset?.defaultAudioFormat ?? "mp3",
  );
  const [audioResult, setAudioResult] = useState<AudioExtractResult | null>(
    null,
  );
  const [audioResultUrl, setAudioResultUrl] = useState<string>("");
  const [whisperModel, setWhisperModel] = useState<WhisperModelId>(
    "Xenova/whisper-tiny.en",
  );
  const [whisperLanguage, setWhisperLanguage] = useState<string>("auto");
  const [whisperTask, setWhisperTask] = useState<"transcribe" | "translate">(
    "transcribe",
  );
  const [whisperSegments, setWhisperSegments] = useState<TranscriptSegment[]>(
    [],
  );
  const [whisperBackend, setWhisperBackend] = useState<
    "webgpu" | "wasm" | null
  >(null);
  const [whisperElapsedMs, setWhisperElapsedMs] = useState<number | null>(null);
  const [whisperProgress, setWhisperProgress] = useState<number>(0);
  const [whisperStatus, setWhisperStatus] = useState<string>("");
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);

  // GIF & Stills state
  const [gifFps, setGifFps] = useState<number>(10);
  const [gifWidth, setGifWidth] = useState<number>(480);
  const [gifResultUrl, setGifResultUrl] = useState<string>("");
  const [gifResultBlob, setGifResultBlob] = useState<Blob | null>(null);
  const [gifFilename, setGifFilename] = useState<string>("clip.gif");
  const [gifMeta, setGifMeta] = useState<string>("");
  const [stills, setStills] = useState<
    Array<ExtractedFrameResult & { previewUrl: string }>
  >([]);

  // Encrypted Share Native Dialog state
  const shareDialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerDownTargetRef = useRef<EventTarget | null>(null);
  const [shareArtifact, setShareArtifact] = useState<ShareArtifact | null>(
    null,
  );
  const [shareCaps, setShareCaps] = useState<ShareCapabilities>({
    p2p: true,
    cloudR2: false,
    maxCloudMb: 0,
  });
  const [shareTtl, setShareTtl] = useState<1 | 24 | 72>(24);
  const [shareBurnAfterRead, setShareBurnAfterRead] = useState<boolean>(false);
  const [shareBusy, setShareBusy] = useState<boolean>(false);
  const [shareProgress, setShareProgress] = useState<number>(0);
  const [shareStatusText, setShareStatusText] = useState<string>("");
  const [shareCloudResult, setShareCloudResult] =
    useState<CloudShareResult | null>(null);
  const [wtePackageInfo, setWtePackageInfo] = useState<{
    url: string;
    filename: string;
    keyString: string;
    sizeBytes: number;
  } | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  const announce = useCallback((msg: string) => {
    setLiveAnnouncement(msg);
  }, []);

  // Sync URL cleanups on change/unmount
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (videoResultUrl) URL.revokeObjectURL(videoResultUrl);
    };
  }, [videoResultUrl]);

  useEffect(() => {
    return () => {
      if (audioResultUrl) URL.revokeObjectURL(audioResultUrl);
    };
  }, [audioResultUrl]);

  useEffect(() => {
    return () => {
      if (gifResultUrl) URL.revokeObjectURL(gifResultUrl);
    };
  }, [gifResultUrl]);

  useEffect(() => {
    return () => {
      if (wtePackageInfo?.url) URL.revokeObjectURL(wtePackageInfo.url);
    };
  }, [wtePackageInfo]);

  useEffect(() => {
    return () => {
      stills.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    };
  }, [stills]);

  const clearOutputs = useCallback(() => {
    setVideoResult(null);
    setVideoResultUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setAudioResult(null);
    setAudioResultUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setGifResultBlob(null);
    setGifResultUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setGifMeta("");
    setStills((prev) => {
      prev.forEach((s) => URL.revokeObjectURL(s.previewUrl));
      return [];
    });
    setWhisperSegments([]);
    setWhisperBackend(null);
    setWhisperElapsedMs(null);
    setProcessError("");
  }, []);

  const loadSelectedFile = useCallback(
    async (file: File) => {
      clearOutputs();
      setProbeError("");
      setIsProbing(true);
      try {
        const info = await probeMediaFile(file);
        const objUrl = URL.createObjectURL(file);
        setSourceFile(file);
        setSourceUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objUrl;
        });
        setProbed(info);
        setTrimStart(0);
        setTrimEnd(Number(info.durationSeconds.toFixed(2)) || 0);
        setCurrentPlayTime(0);
        if (!info.hasVideo && info.hasAudio) {
          setActiveTab("audio-ai");
        }
        announce(`Loaded ${file.name} (${formatBytesCompact(file.size)}).`);
      } catch (err) {
        setProbeError(
          err instanceof Error
            ? err.message
            : "Could not read this media container in your browser.",
        );
      } finally {
        setIsProbing(false);
      }
    },
    [announce, clearOutputs, setActiveTab],
  );

  const lastHandledFileRef = useRef<File | null>(null);
  const lastSampleNonceRef = useRef<number>(0);

  const handleLoadSampleVideo = useCallback(async () => {
    setIsProbing(true);
    setProbeError("");
    try {
      const sampleFile = await generateSampleTestVideo();
      await loadSelectedFile(sampleFile);
    } catch (err) {
      setProbeError(
        err instanceof Error
          ? err.message
          : "WebCodecs sample generator unavailable in this browser.",
      );
      setIsProbing(false);
    }
  }, [loadSelectedFile]);

  useEffect(() => {
    if (initialFile && initialFile !== lastHandledFileRef.current) {
      lastHandledFileRef.current = initialFile;
      void loadSelectedFile(initialFile);
    }
  }, [initialFile, loadSelectedFile]);

  useEffect(() => {
    if (
      initialSampleNonce &&
      initialSampleNonce > 0 &&
      initialSampleNonce !== lastSampleNonceRef.current
    ) {
      lastSampleNonceRef.current = initialSampleNonce;
      void handleLoadSampleVideo();
    }
  }, [initialSampleNonce, handleLoadSampleVideo]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void loadSelectedFile(file);
    e.target.value = "";
  };

  const compressionPlan = useMemo(() => {
    if (!probed) return null;
    const dur = Math.max(
      0.5,
      (trimEnd > trimStart ? trimEnd : probed.durationSeconds) - trimStart,
    );
    return calculateTargetCompressionPlan({
      targetSizeMb: targetMb,
      durationSeconds: dur,
      sourceWidth: probed.width || 1280,
      sourceHeight: probed.height || 720,
      hasAudio: probed.hasAudio,
      keepAudio: !muteAudio,
      maxDimensionOverride: maxDimension > 0 ? maxDimension : undefined,
      sourceFileSizeBytes: sourceFile?.size,
    });
  }, [probed, trimStart, trimEnd, targetMb, muteAudio, maxDimension, sourceFile]);

  const handleRunVideoExport = async (modeOverride?: "target-size" | "quality" | "trim-remux") => {
    if (!sourceFile || !probed) return;
    setIsProcessing(true);
    setProcessError("");
    setProgressPct(0);
    setStatusMessage("Initializing WebCodecs pipeline...");

    try {
      const activeMode =
        modeOverride ?? (activeTab === "trim" ? "trim-remux" : compressMode);
      trackEvent("studio_compress_start", {
        mode: activeMode,
        format: outputVideoFormat,
        platform: selectedPlatformId,
      });
      const res = await processVideoWithMediabunny({
        file: sourceFile,
        probed,
        mode: activeMode,
        targetSizeMb: activeMode === "target-size" ? targetMb : undefined,
        qualityPreset: activeMode === "quality" ? qualityPreset : undefined,
        maxDimension: maxDimension > 0 ? maxDimension : undefined,
        aspectRatio,
        cropPanX,
        cropPanY,
        rotate: rotateDeg,
        flipHorizontal,
        trimStart,
        trimEnd,
        muteAudio,
        preferStreamCopy: activeMode === "trim-remux" ? preferStreamCopy : false,
        outputFormat: outputVideoFormat,
        onProgress: (p, msg) => {
          setProgressPct(Math.round(p * 100));
          setStatusMessage(msg);
        },
        onCancelHandle: (fn) => {
          cancelFnRef.current = fn;
        },
      });

      const outUrl = URL.createObjectURL(res.blob);
      setVideoResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return outUrl;
      });
      setVideoResult(res);
      trackEvent("studio_compress_ok", {
        mode: activeMode,
        format: res.extension,
        streamCopy: res.usedStreamCopy,
        elapsedSec: Math.round(res.elapsedMs / 1000),
      });
      announce(
        `Export ready: ${res.filename} (${formatBytesCompact(res.sizeBytes)}).`,
      );
    } catch (err) {
      trackEvent("studio_compress_err", {
        mode: modeOverride ?? activeTab,
      });
      setProcessError(
        err instanceof Error ? err.message : "Video export failed.",
      );
    } finally {
      cancelFnRef.current = null;
      setIsProcessing(false);
    }
  };

  const handleCancelProcessing = async () => {
    if (cancelFnRef.current) {
      await cancelFnRef.current();
    }
    setIsProcessing(false);
    setStatusMessage("Canceled");
  };

  const handleExtractAudio = async () => {
    if (!sourceFile) return;
    setIsProcessing(true);
    setProcessError("");
    setProgressPct(0);
    setStatusMessage(`Preparing ${audioFormat.toUpperCase()} extraction...`);
    try {
      const res = await extractAudioFile({
        file: sourceFile,
        outputFormat: audioFormat,
        trimStart,
        trimEnd,
        onProgress: (p, msg) => {
          setProgressPct(Math.round(p * 100));
          setStatusMessage(msg);
        },
      });
      const url = URL.createObjectURL(res.blob);
      setAudioResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setAudioResult(res);
      announce(`Audio ready: ${res.filename}.`);
    } catch (err) {
      setProcessError(
        err instanceof Error ? err.message : "Audio extraction failed.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRunWhisper = async () => {
    if (!sourceFile) return;
    setIsTranscribing(true);
    setProcessError("");
    setWhisperProgress(5);
    setWhisperStatus("Extracting 16 kHz mono audio locally...");

    try {
      const { pcm16k } = await extractAudioMono16kForWhisper({
        file: sourceFile,
        trimStart,
        trimEnd,
        onProgress: (p, msg) => {
          setWhisperProgress(Math.round(p * 25));
          setWhisperStatus(msg);
        },
      });

      const res = await runLocalWhisperTranscription({
        audio16kMono: pcm16k,
        modelId: whisperModel,
        language: whisperLanguage,
        task: whisperTask,
        onUpdate: (upd) => {
          setWhisperStatus(upd.message);
          if (upd.device) setWhisperBackend(upd.device);
          if (typeof upd.progress === "number") {
            setWhisperProgress(25 + Math.round(upd.progress * 0.55));
          } else if (upd.stage === "transcribing") {
            setWhisperProgress(85);
          }
        },
      });

      // Offset timestamps cleanly if user trimmed start > 0
      const baseOffset = Math.max(0, trimStart);
      const shiftedSegments = res.segments.map((seg) => ({
        ...seg,
        start: Number((seg.start + baseOffset).toFixed(2)),
        end: Number((seg.end + baseOffset).toFixed(2)),
      }));

      setWhisperSegments(shiftedSegments);
      setWhisperBackend(res.deviceUsed);
      setWhisperElapsedMs(res.elapsedMs);
      setWhisperProgress(100);
      setWhisperStatus(
        `Transcribed locally via ${res.deviceUsed.toUpperCase()} in ${(res.elapsedMs / 1000).toFixed(1)}s`,
      );
      trackEvent("whisper_ok", {
        device: res.deviceUsed,
        model: whisperModel,
        segments: shiftedSegments.length,
      });
      announce(
        `Whisper transcript ready (${shiftedSegments.length} segments).`,
      );
    } catch (err) {
      setProcessError(
        err instanceof Error ? err.message : "Whisper AI transcription failed.",
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleGenerateGif = async () => {
    if (!sourceFile) return;
    setIsProcessing(true);
    setProcessError("");
    setProgressPct(0);
    setStatusMessage("Rendering frames for animated GIF...");

    try {
      const res = await createGifFromVideo({
        file: sourceFile,
        trimStart,
        trimEnd:
          trimEnd > trimStart
            ? Math.min(trimEnd, trimStart + 15)
            : Math.min(probed?.durationSeconds || 5, trimStart + 10),
        fps: gifFps,
        maxWidth: gifWidth,
        aspectRatio,
        onProgress: (p, msg) => {
          setProgressPct(Math.round(p * 100));
          setStatusMessage(msg);
        },
      });

      const url = URL.createObjectURL(res.blob);
      setGifResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setGifResultBlob(res.blob);
      setGifFilename(res.filename);
      setGifMeta(
        `${res.width}×${res.height} • ${res.frameCount} frames • ${formatBytesCompact(res.blob.size)}`,
      );
      announce(`GIF created (${formatBytesCompact(res.blob.size)}).`);
    } catch (err) {
      setProcessError(
        err instanceof Error ? err.message : "GIF export failed.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGrabStills = async (mode: "current" | "burst", format: "image/png" | "image/jpeg") => {
    if (!sourceFile || !probed) return;
    setIsProcessing(true);
    setProcessError("");
    setStatusMessage("Capturing lossless video frame stills...");
    try {
      const start = Math.max(0, trimStart);
      const end =
        trimEnd > start ? trimEnd : Math.max(start + 0.5, probed.durationSeconds);
      const timestamps =
        mode === "current"
          ? [currentPlayTime || start]
          : Array.from({ length: 6 }, (_, i) => start + ((end - start) * i) / 5.5);

      const captured = await extractFrameStills({
        file: sourceFile,
        timestamps,
        format,
      });

      setStills((prev) => {
        prev.forEach((s) => URL.revokeObjectURL(s.previewUrl));
        return captured.map((item) => ({
          ...item,
          previewUrl: URL.createObjectURL(item.blob),
        }));
      });
      announce(`Captured ${captured.length} frame still(s).`);
    } catch (err) {
      setProcessError(
        err instanceof Error ? err.message : "Failed to extract video frames.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadTextFile = (content: string, ext: string, mime = "text/plain") => {
    const base = (probed?.fileName || "transcript").replace(/\.[^/.]+$/, "");
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${base}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const seekMediaTo = (seconds: number) => {
    if (videoPreviewRef.current) {
      videoPreviewRef.current.currentTime = seconds;
      void videoPreviewRef.current.play().catch(() => {});
    } else if (audioPreviewRef.current) {
      audioPreviewRef.current.currentTime = seconds;
      void audioPreviewRef.current.play().catch(() => {});
    }
  };

  const openShareModal = async (artifact: ShareArtifact) => {
    setShareArtifact(artifact);
    setShareCloudResult(null);
    setWtePackageInfo((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setShareStatusText("");
    setShareProgress(0);
    shareDialogRef.current?.showModal();
    const caps = await fetchShareCapabilities();
    setShareCaps(caps);
  };

  const closeShareModal = () => {
    shareDialogRef.current?.close();
  };

  const handleDialogPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    pointerDownTargetRef.current = e.target;
  };

  const handleDialogPointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = shareDialogRef.current;
    if (!dialog) return;
    // Pointerdown/pointerup fallback when HTMLDialogElement lacks closedBy support
    if (
      !("closedBy" in HTMLDialogElement.prototype) &&
      e.target === dialog &&
      pointerDownTargetRef.current === dialog
    ) {
      dialog.close();
    }
    pointerDownTargetRef.current = null;
  };

  const handleBuildEncryptedWtePackage = async () => {
    if (!shareArtifact) return;
    setShareBusy(true);
    setShareProgress(10);
    setShareStatusText("Encrypting file locally using AES-256-GCM...");
    try {
      const { packageBlob, keyString } = await encryptBlobToWtePackage({
        blob: shareArtifact.blob,
        filename: shareArtifact.filename,
        mimeType: shareArtifact.mimeType,
        onProgress: (f) => setShareProgress(10 + Math.round(f * 90)),
      });
      const url = URL.createObjectURL(packageBlob);
      setWtePackageInfo({
        url,
        filename: `${shareArtifact.filename}.wte`,
        keyString,
        sizeBytes: packageBlob.size,
      });
      setShareStatusText("Zero-knowledge .wte encrypted package ready.");
      announce("Encrypted .wte package ready.");
    } catch (err) {
      setShareStatusText(
        err instanceof Error ? err.message : "Encryption failed.",
      );
    } finally {
      setShareBusy(false);
    }
  };

  const handleUploadEncryptedCloudLink = async () => {
    if (!shareArtifact) return;
    setShareBusy(true);
    setShareProgress(5);
    try {
      const res = await uploadEncryptedShareToCloud({
        blob: shareArtifact.blob,
        filename: shareArtifact.filename,
        mimeType: shareArtifact.mimeType,
        ttlHours: shareTtl,
        burnAfterRead: shareBurnAfterRead,
        onProgress: (frac, msg) => {
          setShareProgress(Math.round(frac * 100));
          setShareStatusText(msg);
        },
      });
      setShareCloudResult(res);
      announce("Zero-knowledge encrypted share link generated.");
    } catch (err) {
      setShareStatusText(
        err instanceof Error ? err.message : "Cloud upload failed.",
      );
    } finally {
      setShareBusy(false);
    }
  };

  const copyTextWithNotice = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      announce(`${label} copied to clipboard.`);
    } catch {
      announce(`Unable to access clipboard for ${label}.`);
    }
  };

  const tabs: Array<{ id: StudioTabId; label: string; shortDesc: string }> = [
    {
      id: "compress",
      label: "Shrink / Compress",
      shortDesc: "Target MB / Format",
    },
    {
      id: "trim",
      label: "Trim & Crop",
      shortDesc: "Cut, 9:16, Mute, Rotate",
    },
    {
      id: "audio-ai",
      label: "Audio & AI Whisper",
      shortDesc: "MP3/WAV + SRT Captions",
    },
    {
      id: "gif-frames",
      label: "GIF & Stills",
      shortDesc: "Animated GIF + PNG",
    },
  ];

  const compressionSavingsPct =
    videoResult && probed && probed.fileSizeBytes > 0
      ? Math.round(
          ((probed.fileSizeBytes - videoResult.sizeBytes) /
            probed.fileSizeBytes) *
            1000,
        ) / 10
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <div className="visually-hidden" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Main Studio Card */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
        {/* Top Trust & Privacy Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              On-Device WebCodecs Engine
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              Zero file uploads &bull; Works offline after page load
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/drop"
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              P2P Drop &rarr;
            </Link>
            <Link
              href="/s"
              className="font-semibold text-slate-600 hover:underline dark:text-slate-300"
            >
              Decrypt Link / .wte
            </Link>
          </div>
        </div>

        {/* Workspace Tab Bar */}
        <div
          role="tablist"
          aria-label="Media Studio workspace tools"
          className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/40 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`studio-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`studio-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`studio-focus flex min-h-[48px] flex-col items-start justify-center border-b-2 px-4 py-2.5 text-left transition ${
                  isSelected
                    ? "border-blue-600 bg-white text-blue-700 dark:border-blue-400 dark:bg-slate-900 dark:text-blue-300"
                    : "border-transparent text-slate-600 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:bg-slate-800/50"
                }`}
              >
                <span className="text-sm font-bold">{tab.label}</span>
                <span className="text-[11px] opacity-80">{tab.shortDesc}</span>
              </button>
            );
          })}
        </div>

        {/* Input Zone when no file loaded */}
        {!sourceFile || !probed ? (
          <div className="p-6 md:p-10">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void loadSelectedFile(f);
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                isDragging
                  ? "border-blue-600 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/30"
                  : "border-slate-300 bg-slate-50/60 hover:border-blue-500/70 dark:border-slate-700 dark:bg-slate-950/40"
              }`}
            >
              <svg
                className="h-11 w-11 text-blue-600 dark:text-blue-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 16.5v1.25A2.25 2.25 0 0 0 5.25 20h13.5A2.25 2.25 0 0 0 21 17.75V16.5" strokeLinecap="round" />
              </svg>
              <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                Drop any video or audio file to open in Studio
              </h2>
              <p className="mt-1 max-w-lg text-sm text-slate-600 dark:text-slate-300">
                Supports MP4, MOV, MKV, WebM, MP3, WAV, M4A, and OGG. Large multi-hundred-MB recordings stay on disk without waiting for uploads.
              </p>

              <input
                ref={fileInputRef}
                id="studio-file-input"
                type="file"
                accept="video/*,audio/*,.mkv,.mov,.mp4,.webm,.mp3,.wav,.m4a,.ogg"
                onChange={handleFileInputChange}
                className="visually-hidden"
              />

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={isProbing}
                  onClick={() => fileInputRef.current?.click()}
                  className="studio-focus min-h-[44px] rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {isProbing ? "Reading Metadata..." : "Select Video or Audio File"}
                </button>
                <button
                  type="button"
                  disabled={isProbing}
                  onClick={() => void handleLoadSampleVideo()}
                  className="studio-focus min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Load 4s Sample Clip
                </button>
              </div>

              {probeError && (
                <p role="alert" className="mt-4 text-sm font-medium text-red-600 dark:text-red-400">
                  {probeError}
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Loaded Media Workspace */
          <div className="p-4 md:p-6">
            {/* Loaded File Summary Header */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {probed.fileName}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {probed.containerName} &bull; {formatBytesCompact(probed.fileSizeBytes)} &bull;{" "}
                  {formatTimeClock(probed.durationSeconds)}
                  {probed.hasVideo &&
                    ` • ${probed.width}×${probed.height}${probed.fps ? ` @ ${probed.fps} fps` : ""}${probed.videoCodec ? ` (${probed.videoCodec.toUpperCase()})` : ""}`}
                  {probed.hasAudio &&
                    ` • ${probed.audioCodec?.toUpperCase() || "Audio"}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="studio-focus min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Change File
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void openShareModal({
                      blob: sourceFile,
                      filename: sourceFile.name,
                      mimeType: probed.mimeType || "application/octet-stream",
                    })
                  }
                  className="studio-focus min-h-[38px] rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                >
                  Encrypt &amp; Share Original
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*,audio/*,.mkv,.mov,.mp4,.webm,.mp3,.wav,.m4a,.ogg"
                  onChange={handleFileInputChange}
                  className="visually-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Preview & Trim Scrubber (5 cols) */}
              <div className="min-w-0 space-y-4 lg:col-span-5">
                {probed.hasVideo ? (
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-black dark:border-slate-800">
                    <video
                      ref={videoPreviewRef}
                      src={sourceUrl}
                      controls
                      onTimeUpdate={(e) =>
                        setCurrentPlayTime(e.currentTarget.currentTime)
                      }
                      className="max-h-[320px] w-full object-contain"
                    />
                    {aspectRatio !== "original" && (
                      <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
                        <span className="rounded-full bg-black/75 px-3 py-1 text-[11px] font-semibold text-white">
                          Export Crop Active: {aspectRatio}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Audio Preview
                    </p>
                    <audio
                      ref={audioPreviewRef}
                      src={sourceUrl}
                      controls
                      onTimeUpdate={(e) =>
                        setCurrentPlayTime(e.currentTarget.currentTime)
                      }
                      className="w-full"
                    />
                  </div>
                )}

                {/* Shared Trim Range Controls */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Clip Trim Window ({formatTimeClock(Math.max(0, trimEnd - trimStart))})
                    </p>
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                      Playhead: {currentPlayTime.toFixed(1)}s
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="trim-start-input"
                        className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                      >
                        Start (sec)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          id="trim-start-input"
                          type="number"
                          min={0}
                          max={Math.max(0, trimEnd - 0.1)}
                          step={0.1}
                          value={trimStart}
                          onChange={(e) =>
                            setTrimStart(
                              Math.max(0, Number(e.target.value) || 0),
                            )
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setTrimStart(
                              Math.min(
                                Math.max(0, Number(currentPlayTime.toFixed(2))),
                                Math.max(0, trimEnd - 0.2),
                              ),
                            )
                          }
                          className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
                        >
                          Set In
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="trim-end-input"
                        className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                      >
                        End (sec)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          id="trim-end-input"
                          type="number"
                          min={trimStart + 0.1}
                          max={probed.durationSeconds || 9999}
                          step={0.1}
                          value={trimEnd}
                          onChange={(e) =>
                            setTrimEnd(
                              Math.min(
                                probed.durationSeconds || 9999,
                                Math.max(trimStart + 0.1, Number(e.target.value) || 0),
                              ),
                            )
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setTrimEnd(
                              Math.max(
                                trimStart + 0.2,
                                Number(currentPlayTime.toFixed(2)),
                              ),
                            )
                          }
                          className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
                        >
                          Set Out
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Active Tab Panel (7 cols) */}
              <div className="min-w-0 lg:col-span-7">
                {/* TAB 1: SHRINK / COMPRESS */}
                {activeTab === "compress" && (
                  <div
                    role="tabpanel"
                    id="studio-panel-compress"
                    aria-labelledby="studio-tab-compress"
                    className="space-y-5"
                  >
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setCompressMode("target-size")}
                        className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                          compressMode === "target-size"
                            ? "bg-blue-600 text-white"
                            : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        Exact Target File Size (MB)
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompressMode("quality")}
                        className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                          compressMode === "quality"
                            ? "bg-blue-600 text-white"
                            : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        Quality / Bitrate Preset
                      </button>
                    </div>

                    {compressMode === "target-size" ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                          {PLATFORM_SIZE_PRESETS.map((plat) => {
                            const active =
                              selectedPlatformId === plat.id &&
                              Math.abs(targetMb - plat.targetMb) < 0.05;
                            return (
                              <button
                                key={plat.id}
                                type="button"
                                onClick={() => {
                                  setSelectedPlatformId(plat.id);
                                  setTargetMb(plat.targetMb);
                                }}
                                className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border p-2.5 text-left transition ${
                                  active
                                    ? "border-blue-600 bg-blue-50/70 text-blue-800 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200"
                                    : "border-slate-200 bg-white hover:border-blue-400 dark:border-slate-800 dark:bg-slate-950/40"
                                }`}
                              >
                                <span className="text-xs font-bold">
                                  {plat.shortLabel}
                                </span>
                                <span className="text-[11px] opacity-75">
                                  {plat.badge}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                          <div className="flex items-center justify-between">
                            <label
                              htmlFor="target-mb-range"
                              className="text-sm font-bold text-slate-800 dark:text-slate-200"
                            >
                              Custom Target Limit: {targetMb} MB
                            </label>
                            <input
                              aria-label="Exact Target Megabytes"
                              type="number"
                              min={1}
                              max={500}
                              step={0.5}
                              value={targetMb}
                              onChange={(e) => {
                                setSelectedPlatformId("custom");
                                setTargetMb(
                                  Math.max(1, Number(e.target.value) || 1),
                                );
                              }}
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-right text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          <input
                            id="target-mb-range"
                            type="range"
                            min={2}
                            max={150}
                            step={0.5}
                            value={Math.min(150, targetMb)}
                            onChange={(e) => {
                              setSelectedPlatformId("custom");
                              setTargetMb(Number(e.target.value));
                            }}
                            className="mt-2.5 w-full cursor-pointer"
                          />

                          {compressionPlan && (
                            <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                              <p>
                                Planned encode:{" "}
                                <strong>
                                  {compressionPlan.scaledWidth}&times;
                                  {compressionPlan.scaledHeight}
                                </strong>{" "}
                                @{" "}
                                <strong>
                                  {Math.round(
                                    compressionPlan.videoBitrateBps / 1000,
                                  )}{" "}
                                  kbps video
                                </strong>{" "}
                                {compressionPlan.audioBitrateBps > 0
                                  ? `+ ${Math.round(compressionPlan.audioBitrateBps / 1000)} kbps audio`
                                  : "(no audio)"}
                              </p>
                              {compressionPlan.warning && (
                                <p className="font-medium text-amber-700 dark:text-amber-300">
                                  {compressionPlan.warning}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                        <label
                          htmlFor="quality-preset-select"
                          className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200"
                        >
                          Compression Quality Level
                        </label>
                        <select
                          id="quality-preset-select"
                          value={qualityPreset}
                          onChange={(e) =>
                            setQualityPreset(e.target.value as QualityPresetId)
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="high">High Quality (Smaller Shrink)</option>
                          <option value="medium">Balanced Quality &amp; Size (Recommended)</option>
                          <option value="low">Compact Web (Strong Compression)</option>
                          <option value="very-low">Ultra Compact (Smallest File)</option>
                        </select>
                      </div>
                    )}

                    {/* Container, Resolution Cap & Mute */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="output-format-select"
                          className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Output Format
                        </label>
                        <select
                          id="output-format-select"
                          value={outputVideoFormat}
                          onChange={(e) =>
                            setOutputVideoFormat(
                              e.target.value as VideoOutputFormat,
                            )
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="mp4">MP4 (H.264 + AAC Universal)</option>
                          <option value="webm">WebM (VP9 + Opus Web)</option>
                          <option value="mov">QuickTime MOV</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="max-dim-select"
                          className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Max Resolution
                        </label>
                        <select
                          id="max-dim-select"
                          value={maxDimension}
                          onChange={(e) =>
                            setMaxDimension(Number(e.target.value))
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value={0}>Auto (Smart Fit for Bitrate)</option>
                          <option value={1920}>1080p Full HD Cap</option>
                          <option value={1280}>720p HD Cap</option>
                          <option value={854}>480p Compact Cap</option>
                        </select>
                      </div>
                    </div>

                    <label
                      htmlFor="compress-mute-audio"
                      className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      <input
                        id="compress-mute-audio"
                        type="checkbox"
                        checked={muteAudio}
                        onChange={(e) => setMuteAudio(e.target.checked)}
                        className="h-4 w-4"
                      />
                      Mute / remove audio track (frees extra bitrate for sharper video)
                    </label>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => void handleRunVideoExport()}
                      className="studio-focus min-h-[46px] w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                    >
                      {isProcessing
                        ? "Processing locally..."
                        : compressMode === "target-size"
                          ? `Compress to ≤ ${targetMb} MB (${outputVideoFormat.toUpperCase()})`
                          : `Compress (${qualityPreset}) as ${outputVideoFormat.toUpperCase()}`}
                    </button>
                  </div>
                )}

                {/* TAB 2: TRIM, CROP, ROTATE & REMUX */}
                {activeTab === "trim" && (
                  <div
                    role="tabpanel"
                    id="studio-panel-trim"
                    aria-labelledby="studio-tab-trim"
                    className="space-y-4"
                  >
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Social &amp; Frame Aspect Ratio Crop
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ["original", "Original"],
                            ["16:9", "16:9 Widescreen"],
                            ["9:16", "9:16 Shorts / Reels"],
                            ["1:1", "1:1 Square"],
                            ["4:5", "4:5 Portrait"],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setAspectRatio(val)}
                            className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                              aspectRatio === val
                                ? "bg-blue-600 text-white"
                                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {aspectRatio !== "original" && (
                      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
                        <div>
                          <label
                            htmlFor="crop-pan-x"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Horizontal Pan ({Math.round(cropPanX * 100)}%)
                          </label>
                          <input
                            id="crop-pan-x"
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={cropPanX}
                            onChange={(e) => setCropPanX(Number(e.target.value))}
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="crop-pan-y"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Vertical Pan ({Math.round(cropPanY * 100)}%)
                          </label>
                          <input
                            id="crop-pan-y"
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={cropPanY}
                            onChange={(e) => setCropPanY(Number(e.target.value))}
                            className="w-full"
                          />
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="rotate-deg-select"
                          className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Rotate Video
                        </label>
                        <select
                          id="rotate-deg-select"
                          value={rotateDeg}
                          onChange={(e) =>
                            setRotateDeg(Number(e.target.value) as 0 | 90 | 180 | 270)
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value={0}>No Rotation (0&deg;)</option>
                          <option value={90}>Rotate 90&deg; Clockwise</option>
                          <option value={180}>Rotate 180&deg;</option>
                          <option value={270}>Rotate 270&deg; (90&deg; CCW)</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="trim-format-select"
                          className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Container Format
                        </label>
                        <select
                          id="trim-format-select"
                          value={outputVideoFormat}
                          onChange={(e) =>
                            setOutputVideoFormat(
                              e.target.value as VideoOutputFormat,
                            )
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                          <option value="mp4">MP4 (Universal)</option>
                          <option value="webm">WebM (VP9/Opus)</option>
                          <option value="mov">QuickTime MOV</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <label
                        htmlFor="trim-flip-h"
                        className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        <input
                          id="trim-flip-h"
                          type="checkbox"
                          checked={flipHorizontal}
                          onChange={(e) => setFlipHorizontal(e.target.checked)}
                          className="h-4 w-4"
                        />
                        Flip Horizontally (Mirror image)
                      </label>
                      <label
                        htmlFor="trim-mute"
                        className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        <input
                          id="trim-mute"
                          type="checkbox"
                          checked={muteAudio}
                          onChange={(e) => setMuteAudio(e.target.checked)}
                          className="h-4 w-4"
                        />
                        Strip / Mute Audio Track
                      </label>
                      <label
                        htmlFor="trim-stream-copy"
                        className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        <input
                          id="trim-stream-copy"
                          type="checkbox"
                          checked={preferStreamCopy}
                          onChange={(e) =>
                            setPreferStreamCopy(e.target.checked)
                          }
                          className="h-4 w-4"
                        />
                        Prefer lossless packet stream-copy when no crop/rotate is applied
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => void handleRunVideoExport("trim-remux")}
                      className="studio-focus min-h-[46px] w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                    >
                      Export Trimmed &amp; Edited {outputVideoFormat.toUpperCase()}
                    </button>
                  </div>
                )}

                {/* TAB 3: AUDIO EXTRACTOR & WHISPER AI */}
                {activeTab === "audio-ai" && (
                  <div
                    role="tabpanel"
                    id="studio-panel-audio-ai"
                    aria-labelledby="studio-tab-audio-ai"
                    className="space-y-5"
                  >
                    {/* Section A: Fast Audio Extractor */}
                    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        1. Fast On-Device Audio Extractor
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        Extracts audio across your active trim window without waiting for real-time playback.
                      </p>
                      <div className="mt-3 flex flex-wrap items-end gap-3">
                        <div className="min-w-[180px] flex-1">
                          <label
                            htmlFor="audio-format-select"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Audio Format
                          </label>
                          <select
                            id="audio-format-select"
                            value={audioFormat}
                            onChange={(e) =>
                              setAudioFormat(e.target.value as AudioOutputFormat)
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                          >
                            <option value="mp3">MP3 (192 kbps Universal)</option>
                            <option value="wav">WAV (Lossless 16-bit PCM)</option>
                            <option value="m4a">M4A / AAC (Apple &amp; Podcast)</option>
                            <option value="opus">Opus / WebM (High Efficiency)</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          disabled={isProcessing || !probed.hasAudio}
                          onClick={() => void handleExtractAudio()}
                          className="studio-focus min-h-[42px] rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700"
                        >
                          Extract {audioFormat.toUpperCase()}
                        </button>
                      </div>

                      {!probed.hasAudio && (
                        <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                          No audio track detected inside this file.
                        </p>
                      )}

                      {audioResult && audioResultUrl && (
                        <div className="mt-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {audioResult.filename} ({formatBytesCompact(audioResult.sizeBytes)})
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void openShareModal({
                                    blob: audioResult.blob,
                                    filename: audioResult.filename,
                                    mimeType: audioResult.mimeType,
                                  })
                                }
                                className="rounded-lg border border-emerald-300 px-2.5 py-1 font-semibold text-emerald-800 dark:border-emerald-800 dark:text-emerald-300"
                              >
                                Share
                              </button>
                              <a
                                href={audioResultUrl}
                                download={audioResult.filename}
                                className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                              >
                                Download {audioResult.extension.toUpperCase()}
                              </a>
                            </div>
                          </div>
                          <audio src={audioResultUrl} controls className="w-full" />
                        </div>
                      )}
                    </div>

                    {/* Section B: Private Local Whisper AI Transcriber */}
                    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          2. Private In-Browser AI Whisper Subtitles (.SRT / .VTT)
                        </h3>
                        {whisperBackend && (
                          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800 dark:bg-purple-950/70 dark:text-purple-200">
                            Ran locally via {whisperBackend.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        Downloads quantized ONNX weights once into browser cache and transcribes privately via WebGPU (with automatic WASM fallback).
                      </p>

                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="whisper-model-select"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Whisper Model
                          </label>
                          <select
                            id="whisper-model-select"
                            value={whisperModel}
                            onChange={(e) =>
                              setWhisperModel(e.target.value as WhisperModelId)
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                          >
                            {WHISPER_MODEL_OPTIONS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label} ({m.sizeNote})
                              </option>
                            ))}
                          </select>
                        </div>

                        {whisperModel === "Xenova/whisper-tiny" && (
                          <div>
                            <label
                              htmlFor="whisper-lang-select"
                              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                              Spoken Language / Task
                            </label>
                            <div className="flex gap-2">
                              <select
                                id="whisper-lang-select"
                                value={whisperLanguage}
                                onChange={(e) =>
                                  setWhisperLanguage(e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                              >
                                <option value="auto">Auto Detect</option>
                                <option value="english">English</option>
                                <option value="spanish">Spanish</option>
                                <option value="french">French</option>
                                <option value="german">German</option>
                                <option value="hindi">Hindi</option>
                                <option value="japanese">Japanese</option>
                              </select>
                              <select
                                aria-label="Whisper task"
                                value={whisperTask}
                                onChange={(e) =>
                                  setWhisperTask(
                                    e.target.value as "transcribe" | "translate",
                                  )
                                }
                                className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                              >
                                <option value="transcribe">Transcribe</option>
                                <option value="translate">Translate &rarr; EN</option>
                              </select>
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isTranscribing || !probed.hasAudio}
                        onClick={() => void handleRunWhisper()}
                        className="studio-focus mt-3 min-h-[44px] w-full rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {isTranscribing
                          ? "Transcribing Locally in Worker..."
                          : "Transcribe Audio & Generate .SRT / .VTT"}
                      </button>

                      {isTranscribing && (
                        <div className="mt-3 space-y-1.5">
                          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                            <span>{whisperStatus}</span>
                            <span>{whisperProgress}%</span>
                          </div>
                          <progress
                            className="studio-progress"
                            value={whisperProgress}
                            max={100}
                          />
                        </div>
                      )}

                      {whisperSegments.length > 0 && (
                        <div className="mt-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                              {whisperSegments.length} timed segments
                              {whisperElapsedMs ? ` • ${(whisperElapsedMs / 1000).toFixed(1)}s` : ""}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  downloadTextFile(
                                    segmentsToSrt(whisperSegments),
                                    "srt",
                                  )
                                }
                                className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white dark:bg-blue-600"
                              >
                                .SRT
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadTextFile(
                                    segmentsToVtt(whisperSegments),
                                    "vtt",
                                    "text/vtt",
                                  )
                                }
                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold dark:border-slate-700"
                              >
                                .VTT
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadTextFile(
                                    segmentsToTxt(whisperSegments),
                                    "txt",
                                  )
                                }
                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold dark:border-slate-700"
                              >
                                .TXT
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void copyTextWithNotice(
                                    segmentsToTxt(whisperSegments),
                                    "Transcript",
                                  )
                                }
                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold dark:border-slate-700"
                              >
                                Copy Text
                              </button>
                            </div>
                          </div>

                          <div className="studio-scroll max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                            {whisperSegments.map((seg) => (
                              <button
                                key={`${seg.id}-${seg.start}`}
                                type="button"
                                onClick={() => seekMediaTo(seg.start)}
                                className="flex w-full items-start gap-2.5 rounded-lg p-1.5 text-left text-xs transition hover:bg-blue-50 dark:hover:bg-slate-800"
                              >
                                <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                  {formatTimeClock(seg.start)}
                                </span>
                                <span className="text-slate-800 dark:text-slate-200">
                                  {seg.text}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: GIF & VIDEO FRAMES */}
                {activeTab === "gif-frames" && (
                  <div
                    role="tabpanel"
                    id="studio-panel-gif-frames"
                    aria-labelledby="studio-tab-gif-frames"
                    className="space-y-5"
                  >
                    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Animated GIF Generator (Trim Window up to 15s)
                      </h3>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="gif-fps-select"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Frame Rate (FPS)
                          </label>
                          <select
                            id="gif-fps-select"
                            value={gifFps}
                            onChange={(e) => setGifFps(Number(e.target.value))}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                          >
                            <option value={8}>8 FPS (Compact)</option>
                            <option value={10}>10 FPS (Balanced)</option>
                            <option value={12}>12 FPS (Smooth UI)</option>
                            <option value={15}>15 FPS (Crisp Motion)</option>
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="gif-width-select"
                            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            GIF Width
                          </label>
                          <select
                            id="gif-width-select"
                            value={gifWidth}
                            onChange={(e) => setGifWidth(Number(e.target.value))}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                          >
                            <option value={360}>360 px (Slack / Emoji)</option>
                            <option value={480}>480 px (Standard Web)</option>
                            <option value={640}>640 px (GitHub README / Docs)</option>
                          </select>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isProcessing || !probed.hasVideo}
                        onClick={() => void handleGenerateGif()}
                        className="studio-focus mt-3 min-h-[44px] w-full rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
                      >
                        Create Looping Animated GIF
                      </button>

                      {gifResultUrl && gifResultBlob && (
                        <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {gifMeta}
                            </span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void openShareModal({
                                    blob: gifResultBlob,
                                    filename: gifFilename,
                                    mimeType: "image/gif",
                                  })
                                }
                                className="rounded-lg border border-slate-300 px-2.5 py-1 font-semibold dark:border-slate-700"
                              >
                                Share
                              </button>
                              <a
                                href={gifResultUrl}
                                download={gifFilename}
                                className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white"
                              >
                                Download .GIF
                              </a>
                            </div>
                          </div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={gifResultUrl}
                            alt="Generated animated GIF preview"
                            className="max-h-64 rounded-lg border border-slate-200 dark:border-slate-800"
                          />
                        </div>
                      )}
                    </div>

                    {/* Frame Still Grabber */}
                    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Lossless Video Frame Stills
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isProcessing || !probed.hasVideo}
                          onClick={() =>
                            void handleGrabStills("current", "image/png")
                          }
                          className="studio-focus min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                        >
                          Grab Current Frame (PNG)
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing || !probed.hasVideo}
                          onClick={() =>
                            void handleGrabStills("burst", "image/png")
                          }
                          className="studio-focus min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                        >
                          Extract 6 Keyframes (PNG)
                        </button>
                      </div>

                      {stills.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {stills.map((s) => (
                            <div
                              key={s.id}
                              className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={s.previewUrl}
                                alt={`Captured frame at ${s.timestamp.toFixed(2)}s`}
                                className="h-24 w-full rounded object-cover"
                              />
                              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                                <span className="font-mono text-slate-600 dark:text-slate-300">
                                  {s.timestamp.toFixed(1)}s
                                </span>
                                <a
                                  href={s.previewUrl}
                                  download={s.filename}
                                  className="font-bold text-blue-600 hover:underline dark:text-blue-400"
                                >
                                  Save PNG
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Active Processing Progress */}
                {isProcessing && (
                  <div className="mt-5 space-y-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-blue-900 dark:text-blue-200">
                      <span>{statusMessage}</span>
                      <div className="flex items-center gap-3">
                        <span>{progressPct}%</span>
                        {cancelFnRef.current && (
                          <button
                            type="button"
                            onClick={() => void handleCancelProcessing()}
                            className="rounded border border-blue-400 px-2 py-0.5 text-[11px] font-bold hover:bg-blue-100 dark:hover:bg-blue-900"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                    <progress
                      className="studio-progress"
                      value={progressPct}
                      max={100}
                    />
                  </div>
                )}

                {processError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                  >
                    {processError}
                  </div>
                )}

                {/* Export Telemetry + Side-by-Side Comparison */}
                {videoResult && videoResultUrl && (
                  <div className="mt-5 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                            {compressionSavingsPct !== null && compressionSavingsPct > 0
                              ? `-${compressionSavingsPct}% Smaller`
                              : "Ready"}
                          </span>
                          {videoResult.usedStreamCopy && (
                            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                              Lossless Stream-Copy
                            </span>
                          )}
                          <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                            {(videoResult.elapsedMs / 1000).toFixed(1)}s
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                          {formatBytesCompact(probed.fileSizeBytes)} &rarr;{" "}
                          {formatBytesCompact(videoResult.sizeBytes)} ({videoResult.width}&times;{videoResult.height}{" "}
                          {videoResult.extension.toUpperCase()})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void openShareModal({
                              blob: videoResult.blob,
                              filename: videoResult.filename,
                              mimeType: videoResult.mimeType,
                            })
                          }
                          className="studio-focus min-h-[40px] rounded-xl border border-emerald-400 bg-white px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300"
                        >
                          Encrypt / Share Link
                        </button>
                        <a
                          href={videoResultUrl}
                          download={videoResult.filename}
                          className="studio-focus inline-flex min-h-[40px] items-center rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                        >
                          Download {videoResult.extension.toUpperCase()}
                        </a>
                      </div>
                    </div>

                    <QualityProofCard
                      originalBytes={probed.fileSizeBytes}
                      outputBytes={videoResult.sizeBytes}
                      width={videoResult.width}
                      height={videoResult.height}
                      elapsedMs={videoResult.elapsedMs}
                      targetMb={compressMode === "target-size" ? targetMb : undefined}
                      codecLabel={
                        videoResult.usedStreamCopy
                          ? "Lossless Stream-Copy"
                          : `WebCodecs ${videoResult.extension.toUpperCase()}`
                      }
                    />

                    {sourceUrl && (
                      <details className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60">
                        <summary className="cursor-pointer text-xs font-bold text-slate-900 dark:text-white">
                          Add PII Blur / Pixelate Masks or Burn-In Whisper Captions ({whisperSegments.length} cues ready)
                        </summary>
                        <div className="mt-3">
                          <StudioEnhancePanel
                            sourceUrl={sourceUrl}
                            sourceName={sourceFile?.name || "video.mp4"}
                            segments={whisperSegments}
                          />
                        </div>
                      </details>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/70 pt-3 dark:border-emerald-900/40">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Quality Comparison Preview
                      </span>
                      <div className="flex shrink-0 flex-wrap gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setCompareView("side-by-side")}
                          className={`whitespace-nowrap rounded-lg px-2.5 py-1 font-semibold ${
                            compareView === "side-by-side"
                              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                              : "border border-slate-300 dark:border-slate-700"
                          }`}
                        >
                          Before vs After
                        </button>
                        <button
                          type="button"
                          onClick={() => setCompareView("output")}
                          className={`whitespace-nowrap rounded-lg px-2.5 py-1 font-semibold ${
                            compareView === "output"
                              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                              : "border border-slate-300 dark:border-slate-700"
                          }`}
                        >
                          Processed Only
                        </button>
                      </div>
                    </div>

                    <div
                      className={`grid gap-3 ${
                        compareView === "side-by-side"
                          ? "grid-cols-1 sm:grid-cols-2"
                          : "grid-cols-1"
                      }`}
                    >
                      {compareView === "side-by-side" && (
                        <div>
                          <p className="mb-1 text-[11px] font-semibold uppercase text-slate-600 dark:text-slate-300">
                            Original ({formatBytesCompact(probed.fileSizeBytes)})
                          </p>
                          <video
                            src={sourceUrl}
                            controls
                            className="max-h-56 w-full rounded-xl bg-black"
                          />
                        </div>
                      )}
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                          Processed ({formatBytesCompact(videoResult.sizeBytes)})
                        </p>
                        <video
                          src={videoResultUrl}
                          controls
                          className="max-h-56 w-full rounded-xl bg-black"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Native <dialog> Zero-Knowledge Encrypted & P2P Share Modal */}
      <dialog
        ref={shareDialogRef}
        closedby="any"
        aria-labelledby="share-dialog-title"
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
        className="studio-dialog"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2
                id="share-dialog-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Zero-Knowledge Encrypted Share
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {shareArtifact
                  ? `${shareArtifact.filename} (${formatBytesCompact(shareArtifact.blob.size)})`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={closeShareModal}
              aria-label="Close share dialog"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              &#10005;
            </button>
          </div>

          <div className="mt-4 space-y-5">
            {/* Option 1: Direct Peer-to-Peer Stream */}
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  1. Direct P2P Transfer (Zero Cloud Storage)
                </h3>
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  Unlimited Size
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Stream straight from your browser to the recipient over encrypted WebRTC DataChannels using OPFS disk buffering.
              </p>
              <Link
                href="/drop"
                className="mt-3 inline-flex min-h-[38px] items-center rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Open DropStream Live Transfer &rarr;
              </Link>
            </div>

            {/* Option 2: Encrypted .wte Package OR Edge Vault Link */}
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                2. WebCrypto AES-256-GCM Encrypted Package / Link
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Encrypts chunks locally in memory. Keys live strictly in your URL fragment (<code>#k=...</code>) and never touch our server.
              </p>

              {shareCaps.cloudR2 && (
                <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label htmlFor="share-ttl-select" className="text-xs font-semibold">
                        Expiry:
                      </label>
                      <select
                        id="share-ttl-select"
                        value={shareTtl}
                        onChange={(e) =>
                          setShareTtl(Number(e.target.value) as 1 | 24 | 72)
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value={1}>1 Hour</option>
                        <option value={24}>24 Hours</option>
                        <option value={72}>72 Hours</option>
                      </select>
                    </div>
                    <label
                      htmlFor="share-burn-check"
                      className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold"
                    >
                      <input
                        id="share-burn-check"
                        type="checkbox"
                        checked={shareBurnAfterRead}
                        onChange={(e) => setShareBurnAfterRead(e.target.checked)}
                      />
                      Delete after 1st download
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={shareBusy}
                    onClick={() => void handleUploadEncryptedCloudLink()}
                    className="min-h-[40px] w-full rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Create Encrypted One-Click Link (Max {shareCaps.maxCloudMb} MB)
                  </button>
                </div>
              )}

              {shareCloudResult && (
                <div className="mt-3 space-y-2 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
                  <p className="font-bold text-emerald-900 dark:text-emerald-200">
                    Encrypted Link Ready (Key stays in fragment):
                  </p>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      aria-label="Generated encrypted share link"
                      value={shareCloudResult.shareUrl}
                      className="w-full rounded border border-emerald-300 bg-white px-2 py-1 font-mono text-[11px] dark:border-emerald-800 dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void copyTextWithNotice(
                          shareCloudResult.shareUrl,
                          "Share URL",
                        )
                      }
                      className="shrink-0 rounded bg-emerald-600 px-3 py-1 font-bold text-white"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3">
                <button
                  type="button"
                  disabled={shareBusy}
                  onClick={() => void handleBuildEncryptedWtePackage()}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Generate Portable Encrypted .wte Package (Offline Zero-Knowledge)
                </button>
                {!shareCaps.cloudR2 && (
                  <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    Note: Ephemeral cloud link storage requires Cloudflare R2 bucket binding on the worker; offline <code>.wte</code>{" "}encryption &amp; live P2P streaming work anywhere right now.
                  </p>
                )}
              </div>

              {shareBusy && (
                <div className="mt-3 space-y-1">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {shareStatusText}
                  </p>
                  <progress
                    className="studio-progress"
                    value={shareProgress}
                    max={100}
                  />
                </div>
              )}

              {wtePackageInfo && (
                <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {wtePackageInfo.filename} ({formatBytesCompact(wtePackageInfo.sizeBytes)})
                    </span>
                    <a
                      href={wtePackageInfo.url}
                      download={wtePackageInfo.filename}
                      className="rounded bg-blue-600 px-3 py-1 font-bold text-white"
                    >
                      Download .wte
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      aria-label="Decryption key"
                      value={wtePackageInfo.keyString}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void copyTextWithNotice(
                          wtePackageInfo.keyString,
                          "Decryption Key",
                        )
                      }
                      className="shrink-0 rounded border border-slate-300 px-2.5 py-1 font-semibold dark:border-slate-700"
                    >
                      Copy Key
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Send the <code>.wte</code> file cleanly over email/chat and share the key separately; recipients decrypt offline on{" "}
                    <Link href="/s" className="text-blue-600 underline">
                      webtoolseasy.com/s
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
