import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MediaStudioApp } from "@/components/studio/MediaStudioApp";
import { StudioLandingSections } from "@/components/studio/StudioLandingSections";
import {
  StructuredData,
  generateBreadcrumbSchema,
  generateFAQPageSchema,
  generateHowToSchema,
  generateSoftwareApplicationSchema,
} from "@/components/structuredData";
import {
  getMediaPresetBySlug,
  getPresetSpecs,
  MEDIA_SEO_PRESETS,
} from "@/lib/media-studio/presets";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export function generateStaticParams() {
  return MEDIA_SEO_PRESETS.map((preset) => ({ slug: preset.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const preset = getMediaPresetBySlug(slug);
  if (!preset) {
    return {
      title: "Media Workflow Not Found",
      robots: "noindex, nofollow",
    };
  }

  const canonicalUrl = `${hostname}/media/${preset.slug}`;
  return {
    title: preset.title,
    description: preset.metaDescription,
    keywords: preset.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: preset.title,
      description: preset.metaDescription,
      url: canonicalUrl,
      type: "website",
      siteName: "WebToolsEasy",
    },
    twitter: {
      card: "summary_large_image",
      site: "@webtoolseasy",
      title: preset.title,
      description: preset.metaDescription,
    },
    robots: "index, follow",
  };
}

export default async function MediaPresetPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const preset = getMediaPresetBySlug(slug);

  if (!preset) {
    notFound();
  }

  const canonicalUrl = `${hostname}/media/${preset.slug}`;
  const presetSpecs = getPresetSpecs(preset);
  const structuredSchemas: Array<Record<string, unknown>> = [
    generateBreadcrumbSchema({
      items: [
        { name: "Home", url: hostname },
        { name: "Media Studio", url: `${hostname}/media` },
        { name: preset.h1, url: canonicalUrl },
      ],
    }),
    generateSoftwareApplicationSchema({
      name: preset.h1,
      url: canonicalUrl,
      description: preset.metaDescription,
      applicationCategory: "MultimediaApplication",
      keywords: preset.keywords,
      features: [
        preset.badge,
        "100% On-Device WebCodecs Engine",
        "Zero Server Uploads",
        "No Watermarks or Daily Limits",
      ],
    }),
    generateHowToSchema({
      name: preset.h1,
      description: preset.subtitle,
      steps: preset.howToSteps,
    }),
    generateFAQPageSchema({ faqs: preset.faqs }),
  ];

  return (
    <>
      {structuredSchemas.map((schema, i) => (
        <StructuredData key={`preset-schema-${i}`} data={schema} />
      ))}

      <div className="space-y-6">
        <section className="mx-auto max-w-6xl px-4 pt-6">
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Link href="/" className="hover:underline">
              Studio Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/media" className="hover:underline">
              Presets
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {preset.badge}
            </span>
          </nav>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {preset.h1}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base dark:text-slate-300">
            {preset.subtitle}
          </p>
        </section>

        {/* Pre-Configured Interactive Studio Directly Above The Fold */}
        <MediaStudioApp preset={preset} />

        {/* Technical Benchmark Note + Step-by-Step HowTo */}
        <section
          aria-labelledby="preset-guide-heading"
          className="mx-auto max-w-6xl space-y-6 px-4"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
            <h2
              id="preset-guide-heading"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              How This Workflow Works Under the Hood
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              {preset.benchmarkNote}
            </p>
            <ol className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {preset.howToSteps.map((step, idx) => (
                <li
                  key={step.name}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {step.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Verified Technical Specification & Platform Constraints Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
            <h2
              id="preset-specs-heading"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Technical Specifications &amp; Platform Limits
            </h2>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="preset-specs-heading"
              className="mt-4 max-h-[460px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <table className="w-full border-separate border-spacing-0 text-left text-xs sm:text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  <tr>
                    <th
                      scope="col"
                      className="border-b border-slate-200 px-4 py-3 font-semibold dark:border-slate-800"
                    >
                      Parameter
                    </th>
                    <th
                      scope="col"
                      className="border-b border-slate-200 px-4 py-3 font-semibold dark:border-slate-800"
                    >
                      Verified Constraint / Behavior
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {presetSpecs.map((spec) => (
                    <tr key={spec.label}>
                      <th
                        scope="row"
                        className="sticky left-0 z-0 w-2/5 min-w-[140px] border-b border-slate-100 bg-white px-4 py-3 font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        {spec.label}
                      </th>
                      <td className="border-b border-slate-100 px-4 py-3 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                        {spec.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Preset Specific FAQs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Workflow FAQs
            </h2>
            <div className="mt-3 space-y-3">
              {preset.faqs.map((item) => (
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

        <StudioLandingSections activePreset={preset} compact showAllPresets={false} />
      </div>
    </>
  );
}
