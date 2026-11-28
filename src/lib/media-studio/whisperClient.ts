import type { TranscriptSegment } from "./bitrate";
import type {
  WhisperRunRequest,
  WhisperWorkerOutbound,
} from "@/workers/whisper.worker";

export type WhisperModelId =
  | "Xenova/whisper-tiny.en"
  | "Xenova/whisper-tiny"
  | "Xenova/whisper-base.en";

export const WHISPER_MODEL_OPTIONS: Array<{
  id: WhisperModelId;
  label: string;
  sizeNote: string;
  multilingual: boolean;
}> = [
  {
    id: "Xenova/whisper-tiny.en",
    label: "Whisper Tiny (English, Fast)",
    sizeNote: "~40 MB cached once",
    multilingual: false,
  },
  {
    id: "Xenova/whisper-base.en",
    label: "Whisper Base (English, Higher Accuracy)",
    sizeNote: "~85 MB cached once",
    multilingual: false,
  },
  {
    id: "Xenova/whisper-tiny",
    label: "Whisper Tiny (99 Languages / Translate)",
    sizeNote: "~45 MB cached once",
    multilingual: true,
  },
];

export interface WhisperTranscriptionOutput {
  text: string;
  segments: TranscriptSegment[];
  deviceUsed: "webgpu" | "wasm";
  elapsedMs: number;
}

export interface WhisperProgressUpdate {
  stage: "loading" | "transcribing";
  message: string;
  device?: "webgpu" | "wasm";
  progress?: number;
  file?: string;
}

let sharedWorker: Worker | null = null;

export function terminateWhisperWorker(): void {
  if (sharedWorker) {
    sharedWorker.terminate();
    sharedWorker = null;
  }
}

function getWorker(): Worker {
  if (!sharedWorker) {
    sharedWorker = new Worker(
      new URL("../../workers/whisper.worker.ts", import.meta.url),
      { type: "module" },
    );
  }
  return sharedWorker;
}

export async function runLocalWhisperTranscription(params: {
  audio16kMono: Float32Array;
  modelId: WhisperModelId;
  language?: string;
  task?: "transcribe" | "translate";
  onUpdate?: (update: WhisperProgressUpdate) => void;
}): Promise<WhisperTranscriptionOutput> {
  const worker = getWorker();
  const requestId = `asr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return new Promise<WhisperTranscriptionOutput>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);
    };

    const handleError = (ev: ErrorEvent) => {
      cleanup();
      reject(new Error(ev.message || "Whisper background worker crashed."));
    };

    const handleMessage = (ev: MessageEvent<WhisperWorkerOutbound>) => {
      const msg = ev.data;
      if (!msg || msg.requestId !== requestId) return;

      if (msg.type === "status") {
        params.onUpdate?.({
          stage: msg.stage,
          message: msg.message,
          device: msg.device,
        });
      } else if (msg.type === "progress") {
        params.onUpdate?.({
          stage: "loading",
          message: `Downloading ${msg.file.split("/").pop() || "model"} (${Math.round(msg.progress)}%)`,
          progress: msg.progress,
          file: msg.file,
        });
      } else if (msg.type === "result") {
        cleanup();
        const rawChunks = msg.chunks || [];
        const segments: TranscriptSegment[] = rawChunks.map((chunk, index) => {
          const start = Array.isArray(chunk.timestamp) ? chunk.timestamp[0] : 0;
          const rawEnd = Array.isArray(chunk.timestamp) ? chunk.timestamp[1] : null;
          const nextStart =
            index + 1 < rawChunks.length && Array.isArray(rawChunks[index + 1]?.timestamp)
              ? rawChunks[index + 1].timestamp[0]
              : start + 3;
          const end =
            typeof rawEnd === "number" && Number.isFinite(rawEnd)
              ? Math.max(start + 0.2, rawEnd)
              : Math.max(start + 0.5, nextStart);
          return {
            id: index + 1,
            start,
            end,
            text: (chunk.text || "").trim(),
          };
        });

        resolve({
          text: msg.text.trim(),
          segments:
            segments.length > 0
              ? segments
              : [{ id: 1, start: 0, end: 5, text: msg.text.trim() }],
          deviceUsed: msg.deviceUsed,
          elapsedMs: msg.elapsedMs,
        });
      } else if (msg.type === "error") {
        cleanup();
        reject(new Error(msg.error));
      }
    };

    worker.addEventListener("message", handleMessage);
    worker.addEventListener("error", handleError);

    // Clone into transferable buffer so original caller buffer stays intact if needed
    const audioCopy = new Float32Array(params.audio16kMono);
    const payload: WhisperRunRequest = {
      type: "transcribe",
      requestId,
      audio: audioCopy,
      modelId: params.modelId,
      language: params.language,
      task: params.task,
    };
    worker.postMessage(payload, [audioCopy.buffer]);
  });
}
