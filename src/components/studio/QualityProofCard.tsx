"use client";

import React, { useState } from "react";
import { formatBytesCompact } from "@/lib/media-studio/bitrate";

interface QualityProofCardProps {
  originalBytes: number;
  outputBytes: number;
  width: number;
  height: number;
  elapsedMs: number;
  targetMb?: number;
  codecLabel?: string;
}

export function QualityProofCard({
  originalBytes,
  outputBytes,
  width,
  height,
  elapsedMs,
  targetMb,
  codecLabel = "WebCodecs H.264/AAC",
}: QualityProofCardProps) {
  const [copied, setCopied] = useState(false);
  const deltaPct =
    originalBytes > 0
      ? Math.round(((originalBytes - outputBytes) / originalBytes) * 100)
      : 0;
  const hitTarget =
    targetMb !== undefined && outputBytes <= targetMb * 1024 * 1024;
  const originalRatio =
    originalBytes > 0 ? Math.max(8, Math.min(100, Math.round((outputBytes / originalBytes) * 100))) : 100;

  const summaryLine = `Compressed ${formatBytesCompact(originalBytes)} → ${formatBytesCompact(outputBytes)} (${deltaPct >= 0 ? `-${deltaPct}%` : `+${Math.abs(deltaPct)}%`}) in ${(elapsedMs / 1000).toFixed(1)}s locally with WebToolsEasy (zero upload): https://webtoolseasy.com`;

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryLine);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white to-blue-50/50 p-4 dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-slate-900 dark:to-blue-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
            {deltaPct > 0 ? `-${deltaPct}% Smaller` : "Processed"}
          </span>
          {hitTarget && (
            <span className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              Under {targetMb} MB Cap
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void copySummary()}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {copied ? "Copied!" : "Copy Proof Stats"}
        </button>
      </div>

      {/* Visual Before/After Bar */}
      <div className="mt-3 space-y-2 text-xs">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span>Original</span>
          <span className="font-mono font-semibold">{formatBytesCompact(originalBytes)}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full w-full rounded-full bg-slate-400 dark:bg-slate-600" />
        </div>

        <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300">
          <span className="font-semibold">Zero-Upload Output</span>
          <span className="font-mono font-bold">{formatBytesCompact(outputBytes)}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${originalRatio}%` }}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
        <span>
          <strong className="text-slate-800 dark:text-slate-200">{width}&times;{height}</strong> output
        </span>
        <span>
          <strong className="text-slate-800 dark:text-slate-200">{(elapsedMs / 1000).toFixed(1)}s</strong> local encode
        </span>
        <span>{codecLabel}</span>
        <span>0 bytes uploaded</span>
      </div>
    </div>
  );
}
