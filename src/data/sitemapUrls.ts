import { readdirSync } from "fs";
import path from "path";
import type { MetadataRoute } from "next";
import { getAllCategorySlugs } from "@/data/categories";
import { MEDIA_SEO_PRESETS } from "@/lib/media-studio/presets";

export const HOSTNAME = "https://webtoolseasy.com";

/**
 * Legacy consolidated/retired tool slugs in next.config.mjs that 301 redirect.
 * Excluded strictly from sitemap.xml so bots only crawl live canonical 200 URLs.
 */
const REDIRECTED_TOOL_SLUGS = new Set([
  "uuid-v1-generator",
  "uuid-v3-generator",
  "uuid-v5-generator",
  "uuid-v7-generator",
  "guid-generator",
  "ulid-generator",
  "base64-decode",
  "tip-calculator",
  "fraction-calculator",
  "bmi-calculator",
  "calorie-calculator",
  "text-compare",
  "html-to-markdown",
  "mortgage-calculator",
  "text-editor",
]);

export function getAllSitemapEntries(): MetadataRoute.Sitemap {
  const now = new Date();

  const flagshipEntries: MetadataRoute.Sitemap = [
    {
      url: `${HOSTNAME}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${HOSTNAME}/media`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${HOSTNAME}/studio`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${HOSTNAME}/drop`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${HOSTNAME}/beam`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${HOSTNAME}/codepair`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${HOSTNAME}/tools`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${HOSTNAME}/blog`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ];

  const mediaPresetEntries: MetadataRoute.Sitemap = MEDIA_SEO_PRESETS.map(
    (preset) => ({
      url: `${HOSTNAME}/media/${preset.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    }),
  );

  const categoryEntries: MetadataRoute.Sitemap = getAllCategorySlugs().map(
    (slug) => ({
      url: `${HOSTNAME}/tools/category/${slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    }),
  );

  const toolsDir = path.join(process.cwd(), "src/components/tools");
  let toolEntries: MetadataRoute.Sitemap = [];
  try {
    toolEntries = readdirSync(toolsDir)
      .filter((file) => file.endsWith(".tsx"))
      .map((file) => file.replace(".tsx", ""))
      .filter((slug) => !REDIRECTED_TOOL_SLUGS.has(slug))
      .map((slug) => ({
        url: `${HOSTNAME}/tools/${slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.8,
      }));
  } catch (err) {
    console.warn("Could not read tools directory for sitemap:", err);
  }

  const blogDir = path.join(process.cwd(), "src/data/blog/config");
  let blogEntries: MetadataRoute.Sitemap = [];
  try {
    blogEntries = readdirSync(blogDir)
      .filter((file) => file.endsWith(".ts"))
      .map((file) => ({
        url: `${HOSTNAME}/blog/${file.replace(".ts", "")}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.8,
      }));
  } catch (err) {
    console.warn("Could not read blog directory for sitemap:", err);
  }

  return [
    ...flagshipEntries,
    ...mediaPresetEntries,
    ...categoryEntries,
    ...toolEntries,
    ...blogEntries,
  ];
}

export function getAllSitemapUrls(): string[] {
  return getAllSitemapEntries().map((entry) => entry.url);
}
