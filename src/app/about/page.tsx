import type { Metadata } from "next";
import Link from "next/link";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: "About WebToolsEasy",
  description:
    "Learn about WebToolsEasy — an open-source, zero-upload browser Media Studio and developer lab built on WebCodecs, local Whisper AI, DuckDB-WASM, and WebRTC.",
  alternates: { canonical: `${hostname}/about` },
  robots: "index, follow",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          Open-Source Mission
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          About WebToolsEasy
        </h1>
      </header>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <p>
          WebToolsEasy exists to replace bloated, watermarked, cloud-upload web tools with fast,
          honest, <strong>zero-upload browser software</strong> that stays free forever.
        </p>
        <p>
          Modern browsers already ship hardware video encoders (<strong>WebCodecs</strong>),
          local AI inference (<strong>WebGPU / WASM Whisper</strong>), analytical databases
          (<strong>DuckDB-WASM &amp; SQLite WASM</strong>), standard cryptography
          (<strong>WebCrypto AES-256-GCM</strong>), and encrypted peer-to-peer streaming
          (<strong>WebRTC</strong>). By moving computation to your device, your private videos,
          tokens, documents, and datasets never touch a remote server — and hosting stays fast
          and sustainable.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Flagship Media Studio
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Record or drop video, blur sensitive PII areas, shrink to exact caps (GitHub 9.5 MB,
            Discord 19 MB, Gmail/Outlook MIME-safe 18 MB), burn in offline Whisper captions, and
            share privately via P2P or encrypted links.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Zero-Upload Dev &amp; Data Lab
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Inspect JWTs with JWKS verification, run SQL &amp; DuckDB-WASM queries directly on
            local CSV/Parquet/JSON files, pair-program in CodePair, and convert PDFs to real
            editable <code>.docx</code> documents locally.
          </p>
        </div>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Maintainer &amp; Source Code</h2>
        <p>
          Built and maintained by <strong>Gaurav Kumar Yadav</strong>. All source code is publicly
          auditable under the MIT License on{" "}
          <a
            href="https://github.com/gaurav10610/webtoolseasy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            GitHub
          </a>
          . If WebToolsEasy saves you time, starring the repo or sharing it with your team helps
          keep independent privacy-first tools alive.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/"
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Open Media Studio
          </Link>
          <Link
            href="/contact"
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Contact &amp; Feedback
          </Link>
        </div>
      </section>
    </article>
  );
}
