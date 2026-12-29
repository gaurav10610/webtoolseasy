import type { Metadata } from "next";
import Link from "next/link";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Contact WebToolsEasy for bug reports, feature requests, privacy inquiries, or security disclosures.",
  alternates: { canonical: `${hostname}/contact` },
  robots: "index, follow",
};

export default function ContactPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          Support
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Contact WebToolsEasy
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Questions, bug reports, security disclosures, or preset requests are always welcome.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">GitHub Issues (Fastest)</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Report bugs, browser compatibility issues, or feature ideas directly on our public repo.
          </p>
          <a
            href="https://github.com/gaurav10610/webtoolseasy/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Open an Issue on GitHub &rarr;
          </a>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">General &amp; Privacy Email</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            For partnerships, feedback, or privacy inquiries:
          </p>
          <a
            href="mailto:contact@webtoolseasy.com"
            className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            contact@webtoolseasy.com
          </a>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Security Disclosures</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Please report security vulnerabilities responsibly via GitHub Security Advisories or email.
          </p>
          <a
            href="https://github.com/gaurav10610/webtoolseasy/security/advisories"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            GitHub Security Advisories &rarr;
          </a>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Abuse &amp; DMCA Takedowns</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Report an abusive or infringing encrypted share link for rapid removal.
          </p>
          <Link
            href="/abuse"
            className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Abuse &amp; DMCA Page &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
}
