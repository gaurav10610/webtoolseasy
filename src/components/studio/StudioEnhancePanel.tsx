"use client";

import React, { useRef, useState } from "react";
import {
  exportVideoWithOverlays,
  type CaptionStyleId,
  type RedactionBox,
  type RedactionMode,
} from "@/lib/media-studio/overlayRenderer";
import type { TranscriptSegment } from "@/lib/media-studio/bitrate";
import { trackEvent } from "@/lib/analytics/trackEvent";

interface StudioEnhancePanelProps {
  sourceUrl: string;
  sourceName: string;
  segments: TranscriptSegment[];
  onExported?: (url: string, filename: string, sizeBytes: number) => void;
}

const CAPTION_STYLES: Array<{ id: CaptionStyleId; label: string; desc: string }> = [
  { id: "bold-pill", label: "Bold Pill", desc: "High-contrast dark pill" },
  { id: "minimal-shadow", label: "Minimal", desc: "Clean outlined white text" },
  { id: "neon-accent", label: "Highlight", desc: "Blue badge + yellow text" },
];

export function StudioEnhancePanel({
  sourceUrl,
  sourceName,
  segments,
  onExported,
}: StudioEnhancePanelProps) {
  const [boxes, setBoxes] = useState<RedactionBox[]>([]);
  const [mode, setMode] = useState<RedactionMode>("pixelate");
  const [captionEnabled, setCaptionEnabled] = useState(segments.length > 0);
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleId>("bold-pill");
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [resultName, setResultName] = useState("");

  // Draw rectangle gesture state
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [draftBox, setDraftBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  const getRelPoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getRelPoint(e);
    dragStartRef.current = pt;
    setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const pt = getRelPoint(e);
    const start = dragStartRef.current;
    setDraftBox({
      x: Math.min(start.x, pt.x),
      y: Math.min(start.y, pt.y),
      w: Math.abs(pt.x - start.x),
      h: Math.abs(pt.y - start.y),
    });
  };

  const handlePointerUp = () => {
    if (draftBox && draftBox.w > 0.03 && draftBox.h > 0.03) {
      setBoxes((prev) => [
        ...prev,
        {
          id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ...draftBox,
          mode,
        },
      ]);
      trackEvent("studio_redact_applied", { mode });
    }
    dragStartRef.current = null;
    setDraftBox(null);
  };

  const handleExport = async () => {
    if (boxes.length === 0 && !(captionEnabled && segments.length > 0)) {
      setError("Draw at least one PII redaction box or generate Whisper captions first.");
      return;
    }

    setError("");
    setIsExporting(true);
    setProgress(0);
    try {
      const res = await exportVideoWithOverlays({
        sourceUrl,
        segments,
        options: {
          captionEnabled: captionEnabled && segments.length > 0,
          captionStyle,
          redactionBoxes: boxes,
        },
        onProgress: (f) => setProgress(Math.round(f * 100)),
      });

      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(res.blob);
      const base = sourceName.replace(/\.[^/.]+$/, "") || "studio";
      const fname = `${base}-enhanced.${res.extension}`;
      setResultUrl(url);
      setResultName(fname);
      if (captionEnabled && segments.length > 0) {
        trackEvent("studio_captions_burned", { style: captionStyle });
      }
      onExported?.(url, fname, res.blob.size);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to render enhanced video.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            PII Blur Redaction &amp; Burn-In Captions
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Drag directly over API keys, emails, or sensitive areas to mask them — zero uploads, zero watermarks.
          </p>
        </div>
        {boxes.length > 0 && (
          <button
            type="button"
            onClick={() => setBoxes([])}
            className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
          >
            Clear {boxes.length} {boxes.length === 1 ? "mask" : "masks"}
          </button>
        )}
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Mask:</span>
          {(["pixelate", "blur", "solid"] as RedactionMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg px-2.5 py-1 font-semibold capitalize transition ${
                mode === m
                  ? "bg-blue-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={captionEnabled}
            disabled={segments.length === 0}
            onChange={(e) => setCaptionEnabled(e.target.checked)}
          />
          Burn-in Whisper captions ({segments.length} cues)
        </label>
      </div>

      {captionEnabled && segments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {CAPTION_STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setCaptionStyle(st.id)}
              className={`rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                captionStyle === st.id
                  ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-200"
                  : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              <div className="font-bold">{st.label}</div>
              <div className="text-[10px] opacity-80">{st.desc}</div>
            </button>
          ))}
        </div>
      )}

      {/* Interactive draw canvas overlaid on video */}
      <div
        ref={overlayRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative aspect-video w-full cursor-crosshair select-none overflow-hidden rounded-xl border border-slate-300 bg-black dark:border-slate-700 touch-none"
      >
        <video
          src={sourceUrl}
          className="h-full w-full object-contain pointer-events-none"
          muted
          playsInline
        />
        {boxes.map((b) => (
          <div
            key={b.id}
            style={{
              left: `${b.x * 100}%`,
              top: `${b.y * 100}%`,
              width: `${b.w * 100}%`,
              height: `${b.h * 100}%`,
            }}
            className="absolute border-2 border-amber-400 bg-slate-900/60 backdrop-blur-md"
          >
            <span className="absolute right-0.5 top-0.5 rounded bg-amber-400 px-1 text-[9px] font-bold text-slate-950 uppercase">
              {b.mode}
            </span>
          </div>
        ))}
        {draftBox && (
          <div
            style={{
              left: `${draftBox.x * 100}%`,
              top: `${draftBox.y * 100}%`,
              width: `${draftBox.w * 100}%`,
              height: `${draftBox.h * 100}%`,
            }}
            className="absolute border-2 border-dashed border-blue-400 bg-blue-500/20"
          />
        )}
        {boxes.length === 0 && !draftBox && (
          <div className="pointer-events-none absolute inset-x-0 top-2 text-center">
            <span className="rounded-full bg-black/70 px-3 py-1 text-[11px] font-medium text-white">
              Drag on video to blur / pixelate sensitive areas
            </span>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isExporting}
          onClick={() => void handleExport()}
          className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          {isExporting ? `Rendering locally (${progress}%)...` : "Render Video with Masks / Captions"}
        </button>

        {resultUrl && (
          <a
            href={resultUrl}
            download={resultName}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            Download Enhanced Video
          </a>
        )}
      </div>
    </div>
  );
}
