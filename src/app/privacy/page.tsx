import type { Metadata } from "next";
import Link from "next/link";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How WebToolsEasy handles local browser processing, zero-knowledge encrypted shares, analytics cookies (GA4 & Microsoft Clarity), and your privacy rights.",
  alternates: { canonical: `${hostname}/privacy` },
  robots: "index, follow",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Legal &amp; Transparency
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 29, 2026
        </p>
      </header>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          1. Local-First Processing Guarantee
        </h2>
        <p>
          WebToolsEasy&apos;s Media Studio (video compression, trimming, PII redaction,
          subtitle burn-in, Whisper AI transcription), PDF converters, JWT debugger,
          DuckDB/SQL lab, and utility tools run <strong>100% locally inside your browser</strong>{" "}
          using WebCodecs, WebAssembly, WebGPU, and WebCrypto. Your files, videos, audio,
          JWT tokens, datasets, and source code are <strong>never uploaded</strong> to
          WebToolsEasy servers during processing.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          2. WebRTC P2P &amp; Optional Encrypted Cloud Shares
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>DropStream, BeamSuite &amp; CodePair:</strong> Establish direct peer-to-peer
            encrypted WebRTC connections (DTLS/SRTP). Our Cloudflare Durable Objects signaling
            worker only relays transient room handshake messages (SDP/ICE) and stores no file
            contents or chat history. When direct NAT traversal fails, traffic may pass through
            an encrypted TURN relay.
          </li>
          <li>
            <strong>Zero-Knowledge Encrypted Links (<code>/s</code>):</strong> Files are
            encrypted in your browser with AES-256-GCM before upload. The decryption key stays
            strictly inside the URL fragment (<code>#k=...</code>), which browsers do not send
            to HTTP servers. Ciphertext packages expire automatically (1h, 24h, or 72h) or
            immediately on download when burn-after-read is enabled.
          </li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          3. Analytics &amp; Cookies
        </h2>
        <p>
          We do not require accounts, login cookies, or advertising trackers. However, to
          understand page performance, fix broken UI flows, and improve reliability, production
          pages load:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Google Analytics 4 (GA4):</strong> Measures aggregated page views, device
            categories, referral sources, and anonymous workflow completion/error counts
            (e.g., whether video compression succeeded). Uses first-party analytics cookies
            (such as <code>_ga</code>).
          </li>
          <li>
            <strong>Microsoft Clarity:</strong> Records anonymized session interaction metrics
            and heatmaps to detect rage clicks, layout bugs, and dead controls. Uses first-party
            cookies (such as <code>_clck</code> and <code>_clsk</code>). Clarity masks sensitive
            text inputs by default.
          </li>
        </ul>
        <p>
          You can block these scripts anytime using your browser privacy controls or an ad/tracker
          blocker without breaking any local tool on WebToolsEasy.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          4. Open-Source Verification &amp; Contact
        </h2>
        <p>
          WebToolsEasy is MIT-licensed open source. You can inspect every line of code at{" "}
          <a
            href="https://github.com/gaurav10610/webtoolseasy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            github.com/gaurav10610/webtoolseasy
          </a>
          . For privacy inquiries, email{" "}
          <a
            href="mailto:privacy@webtoolseasy.com"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            privacy@webtoolseasy.com
          </a>{" "}
          or visit our{" "}
          <Link href="/contact" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Contact page
          </Link>
          .
        </p>
      </section>
    </article>
  );
}
