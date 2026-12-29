import type { Metadata } from "next";
import Link from "next/link";
import { MediaStudioApp } from "@/components/studio/MediaStudioApp";
import { StudioLandingSections } from "@/components/studio/StudioLandingSections";
import {
  StructuredData,
  generateFAQPageSchema,
  generateOrganizationSchema,
  generateSoftwareApplicationSchema,
  generateWebsiteSchema,
} from "@/components/structuredData";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: {
    absolute:
      "WebToolsEasy — Zero-Upload Video Compressor, AI Whisper & Encrypted Share",
  },
  description:
    "Compress video for GitHub PRs (10 MB), Discord (20 MB), WhatsApp, and Gmail MIME (25 MB), trim without quality loss, extract audio, generate Whisper AI .SRT subtitles, and share zero-knowledge encrypted files directly in your browser.",
  keywords: [
    "compress video under 10mb",
    "compress video for discord",
    "compress video for whatsapp",
    "browser video compressor no upload",
    "whisper ai subtitle generator offline",
    "trim video without reencoding",
    "zero knowledge encrypted file share",
    "p2p file transfer",
  ],
  alternates: {
    canonical: hostname,
  },
  openGraph: {
    title:
      "WebToolsEasy — Zero-Upload Media Studio + Encrypted Share Engine",
    description:
      "Shrink videos to exact MB targets with WebCodecs, trim & crop 9:16 Reels, transcribe with local AI Whisper, and send zero-knowledge encrypted links.",
    url: hostname,
    type: "website",
    siteName: "WebToolsEasy",
  },
  twitter: {
    card: "summary_large_image",
    site: "@webtoolseasy",
    title: "WebToolsEasy — Zero-Upload Browser Media Studio",
    description:
      "Shrink, trim, transcribe with offline AI Whisper, and share files with client-side AES-256-GCM encryption.",
  },
  robots: "index, follow",
};

const HOME_FAQS = [
  {
    question: "Are my videos or audio files ever uploaded to a cloud server?",
    answer:
      "No. Compression, trimming, 9:16 cropping, GIF encoding, audio extraction, and Whisper AI transcription run 100% locally inside your browser using WebCodecs and WebGPU/WASM Workers.",
  },
  {
    question: "How accurate is Target-Size compression for GitHub, Discord, WhatsApp, and Gmail?",
    answer:
      "You pick the destination cap (GitHub PR 9.5 MB under the 10 MB limit, WhatsApp HD 15.5 MB, Gmail & Outlook MIME-safe 18 MB accounting for ~35% Base64 expansion under 25 MB, Discord Free 19 MB under the 20 MB cap, 50 MB generic/Nitro Basic 48 MB, or custom MB) and the planner reserves 6% container overhead before computing bitrates.",
  },
  {
    question: "Does Whisper transcription work without an OpenAI API key?",
    answer:
      "Yes. Quantized ONNX Whisper weights are cached locally in your browser via Transformers.js and run privately in a background Web Worker using WebGPU when supported or WASM on any device.",
  },
  {
    question: "How does Zero-Knowledge Encrypted Share work?",
    answer:
      "Files are encrypted locally with standard WebCrypto AES-256-GCM before transport. The decryption key stays strictly in the URL #fragment or your clipboard and is never transmitted to servers.",
  },
];

export default function HomePage() {
  const structuredSchemas: Array<Record<string, unknown>> = [
    generateOrganizationSchema(),
    generateWebsiteSchema(),
    generateSoftwareApplicationSchema({
      name: "WebToolsEasy Browser Media Studio",
      url: hostname,
      description:
        "Zero-upload WebCodecs video compressor, lossless trimmer, audio extractor, local AI Whisper subtitle generator, and zero-knowledge encrypted share engine.",
      applicationCategory: "MultimediaApplication",
      keywords: [
        "compress video under 10mb github",
        "compress video for discord 20mb",
        "video compressor online",
        "whisper subtitles offline",
        "zero knowledge file share",
      ],
      features: [
        "Target-Size Video Compression (GitHub 9.5 MB, WhatsApp HD 15.5 MB, Gmail/Outlook MIME 18 MB, Discord Free 19 MB, 50 MB Cap 48 MB)",
        "Fast Packet Stream-Copy Video Trimming & 9:16 Social Cropping",
        "Audio Extraction (MP3, 16-bit WAV, M4A, Opus)",
        "In-Browser AI Whisper Transcription (.SRT, .VTT, .TXT)",
        "WebCrypto AES-256-GCM Encrypted Packaging & WebRTC P2P Transfer",
      ],
    }),
    generateFAQPageSchema({ faqs: HOME_FAQS }),
  ];

  return (
    <>
      {structuredSchemas.map((schema, i) => (
        <StructuredData key={`home-schema-${i}`} data={schema} />
      ))}

      <div className="space-y-6">
        {/* Focused Above-The-Fold Header */}
        <section className="mx-auto max-w-6xl px-4 pt-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-2xl border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700 sm:rounded-full sm:text-xs dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300">
                <span>100% Client-Side</span>
                <span className="hidden sm:inline" aria-hidden="true">&bull;</span>
                <span>WebCodecs + Local AI Whisper + WebRTC P2P</span>
              </div>
              <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                Zero-Upload Browser Media Studio
              </h1>
              <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-300">
                Compress videos to exact MB limits for GitHub PRs, Discord, WhatsApp, or Gmail MIME, trim &amp; crop 9:16 Reels, extract MP3/WAV, generate private Whisper <code>.SRT</code> subtitles, and share zero-knowledge encrypted files — right inside your browser.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/media/compress-video-for-discord"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                Discord 19 MB
              </Link>
              <Link
                href="/media/compress-video-for-github"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                GitHub 9.5 MB
              </Link>
              <Link
                href="/media/transcribe-video-to-srt-offline"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                AI Whisper .SRT
              </Link>
              <Link
                href="/tools"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                109 Classic Tools
              </Link>
            </div>
          </div>
        </section>

        {/* Flagship Interactive Media Studio Workspace (Above the Fold) */}
        <MediaStudioApp defaultTab="compress" />

        {/* Structured Comparison, Presets Directory & Cross-Links */}
        <StudioLandingSections />

        {/* Frequently Asked Questions */}
        <section
          aria-labelledby="home-faq-heading"
          className="defer-section mx-auto max-w-6xl px-4 pb-12"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
            <h2
              id="home-faq-heading"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Frequently Asked Questions
            </h2>
            <div className="mt-4 space-y-3">
              {HOME_FAQS.map((item) => (
                <details
                  key={item.question}
                  className="rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800"
                >
                  <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white">
                    {item.question}
                  </summary>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
