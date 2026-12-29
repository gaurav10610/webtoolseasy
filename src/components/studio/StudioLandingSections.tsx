import Link from "next/link";
import { MEDIA_SEO_PRESETS, type MediaSeoPreset } from "@/lib/media-studio/presets";

const CATEGORY_LABELS: Record<MediaSeoPreset["category"], { heading: string; blurb: string }> = {
  compress: {
    heading: "Platform Size & Video Compression Presets",
    blurb: "Auto-calculated bitrates so your clip lands cleanly under GitHub 10 MB, Discord 20 MB, Gmail/Outlook 25 MB MIME-safe, and 50 MB portal caps.",
  },
  "trim-crop": {
    heading: "Fast Trim, Mute, Rotate & Social Crop",
    blurb: "Reframe widescreen footage to 9:16 Shorts/Reels/TikTok or 1:1 square — or stream-copy cuts in seconds.",
  },
  convert: {
    heading: "Container Remux, WebM, GIF & Frame Capture",
    blurb: "Convert iPhone MOV, OBS MKV, or browser WebM to Fast-Start MP4 or looping GIFs locally.",
  },
  "audio-ai": {
    heading: "Audio Extraction & Private AI Whisper Subtitles",
    blurb: "Pull MP3/WAV/M4A/Opus audio or generate timestamped .SRT/.VTT captions offline with WebGPU Whisper.",
  },
  share: {
    heading: "Zero-Knowledge Encrypted Transfer",
    blurb: "Encrypt packages with WebCrypto AES-256-GCM (#fragment keys) or stream gigabytes over WebRTC P2P.",
  },
};

export function StudioLandingSections({
  activePreset,
  compact = false,
  showAllPresets = true,
}: {
  activePreset?: MediaSeoPreset;
  compact?: boolean;
  showAllPresets?: boolean;
}) {
  const categoriesOrder: MediaSeoPreset["category"][] = [
    "compress",
    "trim-crop",
    "convert",
    "audio-ai",
    "share",
  ];

  const relatedPresets = activePreset
    ? activePreset.relatedSlugs
        .map((s) => MEDIA_SEO_PRESETS.find((p) => p.slug === s))
        .filter((p): p is MediaSeoPreset => Boolean(p))
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 pb-14">
      {activePreset && relatedPresets.length > 0 && (
        <section aria-labelledby="related-workflows-heading" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="related-workflows-heading"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Related Media Workflows
            </h2>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/media"
                className="text-xs font-semibold text-slate-600 hover:underline dark:text-slate-300"
              >
                All {MEDIA_SEO_PRESETS.length} Presets
              </Link>
              <Link
                href={activePreset.legacyToolHref}
                className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Open {activePreset.legacyToolLabel} &rarr;
              </Link>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {relatedPresets.map((rp) => (
              <Link
                key={rp.slug}
                href={`/media/${rp.slug}`}
                className="rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-500/60 hover:bg-blue-50/40 dark:border-slate-800 dark:hover:border-blue-400/50 dark:hover:bg-slate-800/70"
              >
                <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {rp.badge}
                </span>
                <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {rp.h1}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Comparison Matrix */}
      <section aria-labelledby="studio-comparison-heading" className="defer-section rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
        <h2
          id="studio-comparison-heading"
          className="text-xl font-bold text-slate-900 dark:text-white"
        >
          Why Browser WebCodecs + Local AI Beats Cloud Upload Converters
        </h2>
        {/* Mobile Stacked Cards (Zero horizontal clipping on 390px) */}
        <div className="mt-4 space-y-3 sm:hidden">
          {[
            {
              cap: "Privacy & File Handling",
              ours: "100% On-Device — zero bytes leave your machine",
              theirs: "Uploaded to third-party servers & queued",
            },
            {
              cap: "File Size & Daily Caps",
              ours: "No paywall caps; reads chunks lazily via BlobSource",
              theirs: "50–250 MB free caps, paid subscriptions",
            },
            {
              cap: "Encoding Speed",
              ours: "Hardware WebCodecs GPU/CPU + smart stream-copy",
              theirs: "Slow upload + remote queue + re-download wait",
            },
            {
              cap: "Subtitles & Sharing",
              ours: "In-browser Whisper AI (.SRT/.VTT) + AES-256-GCM / P2P Drop",
              theirs: "Separate subscriptions & unencrypted links",
            },
          ].map((row) => (
            <div
              key={row.cap}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/50"
            >
              <p className="font-bold text-slate-900 dark:text-white">{row.cap}</p>
              <p className="mt-1 font-medium text-emerald-700 dark:text-emerald-400">
                WebToolsEasy: {row.ours}
              </p>
              <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                Typical Cloud: {row.theirs}
              </p>
            </div>
          ))}
        </div>

        {/* Desktop Comparison Table */}
        <div className="mt-4 hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <th className="py-3 pr-4">Capability</th>
                <th className="py-3 px-4 text-blue-700 dark:text-blue-400">
                  WebToolsEasy Studio
                </th>
                <th className="py-3 pl-4">Typical Cloud Converters</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800 dark:text-slate-300">
              <tr>
                <td className="py-3 pr-4 font-semibold">Privacy &amp; File Handling</td>
                <td className="py-3 px-4 font-medium text-emerald-700 dark:text-emerald-400">
                  100% On-Device — zero bytes leave your machine
                </td>
                <td className="py-3 pl-4">Uploaded to third-party servers &amp; queued</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">File Size &amp; Daily Caps</td>
                <td className="py-3 px-4 font-medium text-emerald-700 dark:text-emerald-400">
                  No paywall caps; reads chunks lazily via BlobSource
                </td>
                <td className="py-3 pl-4">50–250 MB free caps, paid subscriptions</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">Encoding Speed</td>
                <td className="py-3 px-4">Hardware WebCodecs GPU/CPU + smart stream-copy</td>
                <td className="py-3 pl-4">Slow upload + remote queue + re-download wait</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">Subtitles &amp; Sharing</td>
                <td className="py-3 px-4">
                  In-browser Whisper AI (.SRT/.VTT) + AES-256-GCM / P2P Drop
                </td>
                <td className="py-3 pl-4">Separate subscriptions &amp; unencrypted links</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Suite Ecosystem Bridges */}
      {!compact && (
        <section aria-labelledby="suite-ecosystem-heading" className="defer-section rounded-2xl border border-slate-200 bg-slate-50/80 p-6 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="suite-ecosystem-heading"
                className="text-xl font-bold text-slate-900 dark:text-white"
              >
                Zero-Cloud Peer-to-Peer &amp; Developer Ecosystem
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Built on the same local-first privacy foundation across every workflow on webtoolseasy.com.
              </p>
            </div>
            <Link
              href="/tools"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Browse All 100+ Utility Tools &rarr;
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <Link
              href="/drop"
              className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-500/60 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                P2P File Transfer (OPFS Streaming)
              </span>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                DropStream Live Transfer &rarr;
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Stream gigabyte raw videos or folders directly device-to-device via WebRTC DataChannels.
              </p>
            </Link>
            <Link
              href="/beam"
              className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-purple-500/60 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                1:1 Wireless Camera Bridge
              </span>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                BeamSuite Camera to OBS &rarr;
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Turn your phone camera or screen into a low-latency 1080p OBS Browser Source over encrypted 1:1 WebRTC.
              </p>
            </Link>
            <Link
              href="/codepair"
              className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-emerald-500/60 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                P2P IDE + WASM Runtimes
              </span>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                CodePair Collaborative IDE &rarr;
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Pair program over WebRTC with Python (Pyodide), SQLite WASM, TypeScript, and JavaScript.
              </p>
            </Link>
          </div>
        </section>
      )}

      {/* Programmatic SEO Hub: All Targeted Studio Presets */}
      {showAllPresets && (
        <section aria-labelledby="all-presets-directory-heading" className="defer-section space-y-6">
          <div>
            <h2
              id="all-presets-directory-heading"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Specialized Media Studio Presets ({MEDIA_SEO_PRESETS.length})
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Jump directly into a pre-configured zero-upload preset tuned for your destination or container format.
            </p>
          </div>

          <div className="space-y-6">
            {categoriesOrder.map((catKey) => {
              const items = MEDIA_SEO_PRESETS.filter((p) => p.category === catKey);
              if (items.length === 0) return null;
              const meta = CATEGORY_LABELS[catKey];
              return (
                <div
                  key={catKey}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {meta.heading}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {meta.blurb}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((item) => (
                      <Link
                        key={item.slug}
                        href={`/media/${item.slug}`}
                        className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium leading-snug text-slate-800 transition hover:border-blue-500/60 hover:bg-blue-50/40 dark:border-slate-800 dark:text-slate-200 dark:hover:border-blue-400/50 dark:hover:bg-slate-800"
                      >
                        <span>{item.h1}</span>
                        <span className="mt-0.5 shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {item.badge}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
