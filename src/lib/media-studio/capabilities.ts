/**
 * Client-side browser media capability detector.
 * Identifies missing WebCodecs / AudioEncoder / WebGPU / OPFS support upfront
 * (e.g., Firefox Android or older iOS Safari < 26) so users receive honest,
 * actionable guidance instead of cryptic encoder errors.
 */

export interface MediaCapabilities {
  hasVideoEncoder: boolean;
  hasVideoDecoder: boolean;
  hasAudioEncoder: boolean;
  hasAudioDecoder: boolean;
  hasWebCodecsFull: boolean;
  hasWebGpu: boolean;
  hasOpfs: boolean;
  hasSharedArrayBuffer: boolean;
  warning: string | null;
}

export function detectMediaCapabilities(): MediaCapabilities {
  if (typeof window === "undefined") {
    return {
      hasVideoEncoder: true,
      hasVideoDecoder: true,
      hasAudioEncoder: true,
      hasAudioDecoder: true,
      hasWebCodecsFull: true,
      hasWebGpu: false,
      hasOpfs: false,
      hasSharedArrayBuffer: false,
      warning: null,
    };
  }

  const hasVideoEncoder = typeof window.VideoEncoder !== "undefined";
  const hasVideoDecoder = typeof window.VideoDecoder !== "undefined";
  const hasAudioEncoder = typeof window.AudioEncoder !== "undefined";
  const hasAudioDecoder = typeof window.AudioDecoder !== "undefined";
  const hasWebCodecsFull =
    hasVideoEncoder && hasVideoDecoder && hasAudioEncoder && hasAudioDecoder;
  const hasWebGpu = "gpu" in navigator;
  const hasOpfs =
    typeof navigator.storage?.getDirectory === "function";
  const hasSharedArrayBuffer = typeof SharedArrayBuffer !== "undefined";

  let warning: string | null = null;
  if (!hasVideoEncoder || !hasVideoDecoder) {
    warning =
      "Your browser does not support WebCodecs video encoding (e.g., Firefox for Android). Try Chrome, Edge, desktop Firefox 130+, or Safari 26+ for hardware-accelerated zero-upload video processing.";
  } else if (!hasAudioEncoder || !hasAudioDecoder) {
    warning =
      "Your browser supports WebCodecs video but lacks full audio encoding (common on Safari/iOS < 26). Video-only/muted exports work best; update Safari or use Chrome/Edge for full audio + video.";
  }

  return {
    hasVideoEncoder,
    hasVideoDecoder,
    hasAudioEncoder,
    hasAudioDecoder,
    hasWebCodecsFull,
    hasWebGpu,
    hasOpfs,
    hasSharedArrayBuffer,
    warning,
  };
}
