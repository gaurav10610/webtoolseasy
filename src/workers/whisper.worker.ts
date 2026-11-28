/// <reference lib="webworker" />
import {
  env,
  pipeline,
  type AutomaticSpeechRecognitionPipeline,
} from "@huggingface/transformers";

export interface WhisperRunRequest {
  type: "transcribe";
  requestId: string;
  audio: Float32Array;
  modelId: string;
  language?: string;
  task?: "transcribe" | "translate";
}

export interface WhisperChunk {
  timestamp: [number, number | null];
  text: string;
}

export type WhisperWorkerOutbound =
  | {
      type: "status";
      requestId: string;
      stage: "loading" | "transcribing";
      message: string;
      device: "webgpu" | "wasm";
    }
  | {
      type: "progress";
      requestId: string;
      file: string;
      progress: number;
      loaded?: number;
      total?: number;
    }
  | {
      type: "result";
      requestId: string;
      deviceUsed: "webgpu" | "wasm";
      text: string;
      chunks: WhisperChunk[];
      elapsedMs: number;
    }
  | {
      type: "error";
      requestId: string;
      error: string;
    };

let cachedModelId: string | null = null;
let cachedDevice: "webgpu" | "wasm" = "wasm";
let transcriberPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;

async function hasUsableWebGpuAdapter(): Promise<boolean> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown | null> };
    };
    if (!nav?.gpu?.requestAdapter) return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function getOrCreatePipeline(
  modelId: string,
  requestId: string,
): Promise<{ pipe: AutomaticSpeechRecognitionPipeline; deviceUsed: "webgpu" | "wasm" }> {
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  if (transcriberPromise && cachedModelId === modelId) {
    const pipe = await transcriberPromise;
    return { pipe, deviceUsed: cachedDevice };
  }

  const preferWebGpu = await hasUsableWebGpuAdapter();

  const loadForDevice = async (
    targetDevice: "webgpu" | "wasm",
  ): Promise<AutomaticSpeechRecognitionPipeline> => {
    self.postMessage({
      type: "status",
      requestId,
      stage: "loading",
      device: targetDevice,
      message:
        targetDevice === "webgpu"
          ? `Loading ${modelId} on WebGPU (local GPU)...`
          : `Loading ${modelId} on WebAssembly (local CPU)...`,
    } satisfies WhisperWorkerOutbound);

    return pipeline("automatic-speech-recognition", modelId, {
      device: targetDevice,
      dtype:
        targetDevice === "webgpu"
          ? { encoder_model: "fp32", decoder_model_merged: "q4" }
          : "q8",
      progress_callback: (info) => {
        if (info.status === "progress") {
          self.postMessage({
            type: "progress",
            requestId,
            file: info.file || modelId,
            progress: typeof info.progress === "number" ? info.progress : 0,
            loaded: typeof info.loaded === "number" ? info.loaded : undefined,
            total: typeof info.total === "number" ? info.total : undefined,
          } satisfies WhisperWorkerOutbound);
        }
      },
    });
  };

  cachedModelId = modelId;
  if (preferWebGpu) {
    try {
      cachedDevice = "webgpu";
      transcriberPromise = loadForDevice("webgpu");
      const pipe = await transcriberPromise;
      return { pipe, deviceUsed: "webgpu" };
    } catch {
      transcriberPromise = null;
    }
  }

  cachedDevice = "wasm";
  transcriberPromise = loadForDevice("wasm");
  try {
    const pipe = await transcriberPromise;
    return { pipe, deviceUsed: "wasm" };
  } catch (err) {
    transcriberPromise = null;
    cachedModelId = null;
    throw err;
  }
}

self.addEventListener("message", async (event: MessageEvent<WhisperRunRequest>) => {
  const data = event.data;
  if (!data || data.type !== "transcribe") return;

  const { requestId, audio, modelId, language, task = "transcribe" } = data;
  const startedAt = performance.now();

  try {
    const { pipe, deviceUsed } = await getOrCreatePipeline(modelId, requestId);

    self.postMessage({
      type: "status",
      requestId,
      stage: "transcribing",
      device: deviceUsed,
      message: `Transcribing locally with ${deviceUsed.toUpperCase()}...`,
    } satisfies WhisperWorkerOutbound);

    const isEnglishOnly = modelId.endsWith(".en");
    const runOptions: Record<string, unknown> = {
      chunk_length_s: 30,
      stride_length_s: 5,
      return_timestamps: true,
    };

    if (!isEnglishOnly) {
      runOptions.task = task;
      if (language && language !== "auto") {
        runOptions.language = language;
      }
    }

    const result = await pipe(audio, runOptions);
    const single = Array.isArray(result) ? result[0] : result;

    self.postMessage({
      type: "result",
      requestId,
      deviceUsed,
      text: single?.text || "",
      chunks: (single?.chunks || []) as WhisperChunk[],
      elapsedMs: Math.round(performance.now() - startedAt),
    } satisfies WhisperWorkerOutbound);
  } catch (err) {
    self.postMessage({
      type: "error",
      requestId,
      error: err instanceof Error ? err.message : "Local Whisper transcription failed.",
    } satisfies WhisperWorkerOutbound);
  }
});
