import type { Metadata } from "next";
import Link from "next/link";
import { MEDIA_SEO_PRESETS, type MediaSeoPreset } from "@/lib/media-studio/presets";
import {
  StructuredData,
  generateBreadcrumbSchema,
  generateWebApplicationSchema,
} from "@/components/structuredData";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: "All Media Studio Presets — Compress, Trim, Convert & Whisper AI",
  description:
    "Browse 30 specialized zero-upload video, audio, GIF, and Whisper subtitle workflows tailored for Discord (20 MB), GitHub PRs (10 MB), Gmail/Outlook MIME caps, WhatsApp, and MOV/MKV/WebM conversion.",
  alternates: {
    canonical: `${hostname}/media`,
  },
  robots: "index, follow",
};

const GROUPS: Array<{ key: MediaSeoPreset["category"]; title: string }> = [
  { key: "compress", title: "Target-Size & Video Compression" },
  { key: "trim-crop", title: "Trimming, Muting, Rotation & Social Crops" },
  { key: "convert", title: "Container Remux, GIF & Frame Capture" },
  { key: "audio-ai", title: "Audio Extraction & Offline Whisper AI" },
  { key: "share", title: "Private Encrypted Transfer" },
];

export default function MediaDirectoryPage() {
  const schemas: Array<Record<string, unknown>> = [
    generateBreadcrumbSchema({
      items: [
        { name: "Home", url: hostname },
        { name: "Media Studio Presets", url: `${hostname}/media` },
      ],
    }),
    generateWebApplicationSchema({
      name: "WebToolsEasy Media Studio Presets",
      url: `${hostname}/media`,
      description:
        "Curated zero-upload video compression, trimming, conversion, and AI Whisper transcription presets.",
      applicationCategory: "MultimediaApplication",
      keywords: [
        "video compression presets",
        "compress video for discord",
        "compress video for whatsapp",
        "mov to mp4 offline",
      ],
    }),
  ];

  return (
    <>
      {schemas.map((schema, i) => (
        <StructuredData key={`media-dir-schema-${i}`} data={schema} />
      ))}
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Zero-Upload Media Studio Workflows ({MEDIA_SEO_PRESETS.length})
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
            Select a preset workflow tuned for your platform upload limit, social aspect ratio, or subtitle workflow. Every preset runs directly inside your browser using WebCodecs hardware pipelines.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              Launch Full Studio &rarr;
            </Link>
            <Link
              href="/drop"
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              DropStream Live P2P
            </Link>
          </div>
        </div>

        <div className="space-y-6">
          {GROUPS.map((group) => {
            const list = MEDIA_SEO_PRESETS.filter((p) => p.category === group.key);
            return (
              <section
                key={group.key}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {group.title}
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((preset) => (
                    <Link
                      key={preset.slug}
                      href={`/media/${preset.slug}`}
                      className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-500 dark:border-slate-800 dark:hover:border-blue-400"
                    >
                      <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {preset.badge}
                      </span>
                      <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                        {preset.h1}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                        {preset.subtitle}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
