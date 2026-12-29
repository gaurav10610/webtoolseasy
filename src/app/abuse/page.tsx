import type { Metadata } from "next";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: "Abuse & DMCA Takedown Reporting",
  description:
    "How to report illegal content, malware, or copyright-infringing encrypted share links hosted temporarily on WebToolsEasy.",
  alternates: { canonical: `${hostname}/abuse` },
  robots: "index, follow",
};

export default function AbusePage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
          Trust &amp; Safety
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Abuse &amp; DMCA Takedown Policy
        </h1>
      </header>

      <section className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <p>
          WebToolsEasy tools operate client-side, and optional encrypted share links (
          <code>/s?id=...</code>) store only zero-knowledge AES-256-GCM ciphertext that
          automatically expires within 1&ndash;72 hours. Because encryption keys stay in URL
          fragments (<code>#k=...</code>), we cannot inspect ciphertext contents proactively.
        </p>
        <p>
          However, we act promptly on valid reports of malware, illegal content, or copyright
          infringement. To request immediate removal of an encrypted share object, email{" "}
          <a
            href="mailto:abuse@webtoolseasy.com"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            abuse@webtoolseasy.com
          </a>{" "}
          with:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>The exact share ID from the URL (e.g., <code>id=abc123...</code> — omit the <code>#k=</code> key if you prefer).</li>
          <li>A brief description of the violation or DMCA ownership claim.</li>
          <li>Your contact information for follow-up confirmation.</li>
        </ul>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Note: Share creators can also delete an uploaded ciphertext object immediately using the
          delete token generated when creating the link.
        </p>
      </section>
    </article>
  );
}
