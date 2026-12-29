"use client";

import "@/styles/media-studio.css";
import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import type { MediaSeoPreset, StudioTabId } from "@/lib/media-studio/presets";
import { detectMediaCapabilities } from "@/lib/media-studio/capabilities";
import { trackEvent } from "@/lib/analytics/trackEvent";

const MediaStudioWorkspace = dynamic(() => import("./MediaStudioWorkspace"), {
  ssr: false,
  loading: () => (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
        <div
          className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
          Initializing local WebCodecs engine...
        </p>
      </div>
    </div>
  ),
});

interface MediaStudioAppProps {
  preset?: MediaSeoPreset;
  defaultTab?: StudioTabId;
}

const STUDIO_TABS: Array<{ id: StudioTabId; label: string; shortDesc: string }> = [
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

export function MediaStudioApp({ preset, defaultTab }: MediaStudioAppProps) {
  const [activeTab, setActiveTab] = useState<StudioTabId>(
    preset?.initialTab ?? defaultTab ?? "compress",
  );
  const [engaged, setEngaged] = useState(false);
  const [initialFile, setInitialFile] = useState<File | null>(null);
  const [sampleNonce, setSampleNonce] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [capWarning, setCapWarning] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const caps = detectMediaCapabilities();
    if (caps.warning) {
      setCapWarning(caps.warning);
      trackEvent("webcodecs_unsupported", {
        hasVideoEncoder: caps.hasVideoEncoder,
        hasAudioEncoder: caps.hasAudioEncoder,
      });
    }
  }, []);

  const warmWorkspace = () => {
    void import("./MediaStudioWorkspace");
  };

  const launchWithFile = (file: File) => {
    setInitialFile(file);
    setEngaged(true);
  };

  const launchWithSample = () => {
    setSampleNonce((n) => n + 1);
    setEngaged(true);
  };

  if (engaged) {
    return (
      <MediaStudioWorkspace
        preset={preset}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        initialFile={initialFile}
        initialSampleNonce={sampleNonce}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
        {/* Top Trust & Privacy Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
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

        {/* Browser Capability Warning (Firefox Android / Safari < 26) */}
        {capWarning && (
          <div
            role="status"
            className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <strong>Browser compatibility note:</strong> {capWarning}
          </div>
        )}

        {/* Workspace Tab Bar */}
        <div
          role="tablist"
          aria-label="Media Studio workspace tools"
          className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/40 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
        >
          {STUDIO_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`studio-tab-${tab.id}`}
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`studio-focus flex min-h-[48px] flex-col items-start justify-center border-b-2 px-4 py-2.5 text-left transition ${
                  isSelected
                    ? "border-blue-600 bg-white text-blue-700 dark:border-blue-400 dark:bg-slate-900 dark:text-blue-300"
                    : "border-transparent text-slate-600 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:bg-slate-800/50"
                }`}
              >
                <span className="text-sm font-bold">{tab.label}</span>
                <span className="text-[11px] opacity-85">{tab.shortDesc}</span>
              </button>
            );
          })}
        </div>

        {/* Zero-Payload Dropzone Until Engaged */}
        <div className="p-6 md:p-10">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
              warmWorkspace();
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) launchWithFile(f);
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
              <path
                d="M12 16V4m0 0-4 4m4-4 4 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M3 16.5v1.25A2.25 2.25 0 0 0 5.25 20h13.5A2.25 2.25 0 0 0 21 17.75V16.5"
                strokeLinecap="round"
              />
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
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) launchWithFile(file);
              }}
              className="visually-hidden"
            />

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onMouseEnter={warmWorkspace}
                onFocus={warmWorkspace}
                onClick={() => fileInputRef.current?.click()}
                className="studio-focus min-h-[44px] rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                Select Video or Audio File
              </button>
              <button
                type="button"
                onMouseEnter={warmWorkspace}
                onFocus={warmWorkspace}
                onClick={launchWithSample}
                className="studio-focus min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Load 4s Sample Clip
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
