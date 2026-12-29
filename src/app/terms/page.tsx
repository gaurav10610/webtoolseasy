import type { Metadata } from "next";
import Link from "next/link";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Terms of use and acceptable use policy for WebToolsEasy free client-side media, developer, and P2P web utilities.",
  alternates: { canonical: `${hostname}/terms` },
  robots: "index, follow",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          Legal &amp; Policies
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Terms of Use
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 29, 2026
        </p>
      </header>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          1. Free &amp; Open-Source Service
        </h2>
        <p>
          WebToolsEasy provides free browser-based media, developer, PDF, and peer-to-peer
          collaboration tools under the MIT License (source code available on{" "}
          <a
            href="https://github.com/gaurav10610/webtoolseasy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            GitHub
          </a>
          ). Tools are provided &ldquo;as is&rdquo; without warranties of uninterrupted
          availability or fitness for a particular purpose.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          2. Acceptable Use (Encrypted Shares &amp; P2P)
        </h2>
        <p>You agree not to use WebToolsEasy&apos;s signaling or encrypted cloud share endpoints to:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Distribute malware, phishing payloads, illegal content, or infringing copyrighted material.</li>
          <li>Attempt to exhaust storage quotas, bypass rate limits, or disrupt service availability.</li>
          <li>Impersonate another person or organization.</li>
        </ul>
        <p>
          We may remove any encrypted ciphertext object reported for abuse or violating these
          terms immediately without prior notice. See our{" "}
          <Link href="/abuse" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Abuse &amp; DMCA Reporting page
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          3. Your Data &amp; Responsibility
        </h2>
        <p>
          Because processing runs locally, you are responsible for keeping backups of original
          files, safeguarding decryption keys (<code>#k=...</code> fragments cannot be recovered
          if lost), and reviewing output files (such as redacted screenshots or converted PDFs)
          before publishing them externally.
        </p>
      </section>
    </article>
  );
}
