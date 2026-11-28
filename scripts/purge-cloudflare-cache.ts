import fs from "fs";
import path from "path";

// Default Zone ID for webtoolseasy.com (verified via Cloudflare API)
export const DEFAULT_ZONE_ID = "6f436a993dd8b3ebdbd932a53a841b1f";
export const DEFAULT_HOST = "https://webtoolseasy.com";
export const CF_MAX_PURGE_CHUNK = 30; // Cloudflare API limit: max 30 URLs per purge call

export const CORE_SITE_PATHS = [
  "/",
  "/media",
  "/studio",
  "/drop",
  "/beam",
  "/codepair",
  "/s",
  "/tools",
  "/blog",
  "/sitemap.xml",
  "/robots.txt",
  "/llms.txt",
  "/manifest.webmanifest",
];

/**
 * Loads environment variables from local .env files if not already set in process.env.
 */
function loadLocalEnvFiles(): void {
  const envFiles = [".env.local", ".env.production", ".env"];
  for (const file of envFiles) {
    const fullPath = path.join(process.cwd(), file);
    if (!fs.existsSync(fullPath)) continue;
    try {
      const content = fs.readFileSync(fullPath, "utf8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    } catch {
      // Ignore unreadable env files
    }
  }
}

loadLocalEnvFiles();

interface CloudflareApiError {
  code?: number;
  message?: string;
}

interface CloudflareApiResponse {
  success?: boolean;
  errors?: CloudflareApiError[];
}

export interface CloudflarePurgeOptions {
  urls?: string[];
  mediaSlugs?: string[];
  toolSlugs?: string[];
  includeCore?: boolean;
  filePath?: string;
  purgeAll?: boolean;
  force?: boolean;
  dryRun?: boolean;
  zoneId?: string;
  apiToken?: string;
  apiKey?: string;
  email?: string;
}

export interface PurgeResult {
  success: boolean;
  totalUrls: number;
  purgedUrls: string[];
  batchesCount: number;
  errors?: string[];
}

/**
 * Normalizes a URL or relative path to a full canonical URL: https://webtoolseasy.com/...
 */
export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${DEFAULT_HOST}${cleanPath}`;
}

/**
 * Expands a media workflow slug or path into its canonical route + directory + sitemap.
 */
export function expandMediaUrls(slugOrPath: string): string[] {
  const clean = slugOrPath
    .trim()
    .replace(/^https?:\/\/webtoolseasy\.com/, "")
    .replace(/^\/media\//, "")
    .replace(/^\/+/, "");
  if (!clean) return [`${DEFAULT_HOST}/media`, `${DEFAULT_HOST}/sitemap.xml`];
  return [
    `${DEFAULT_HOST}/media/${clean}`,
    `${DEFAULT_HOST}/media`,
    `${DEFAULT_HOST}/sitemap.xml`,
  ];
}

/**
 * Expands a classic tool slug or path into its canonical route + directory + sitemap.
 */
export function expandToolUrls(slugOrPath: string): string[] {
  const clean = slugOrPath
    .trim()
    .replace(/^https?:\/\/webtoolseasy\.com/, "")
    .replace(/^\/tools\//, "")
    .replace(/^\/+/, "");
  if (!clean) return [`${DEFAULT_HOST}/tools`, `${DEFAULT_HOST}/sitemap.xml`];
  return [
    `${DEFAULT_HOST}/tools/${clean}`,
    `${DEFAULT_HOST}/tools`,
    `${DEFAULT_HOST}/sitemap.xml`,
  ];
}

/**
 * Core purge function that calls Cloudflare's Cache Purge API.
 */
export async function purgeCloudflareCache(
  options: CloudflarePurgeOptions,
): Promise<PurgeResult> {
  const zoneId =
    options.zoneId || process.env.CLOUDFLARE_ZONE_ID || DEFAULT_ZONE_ID;
  const apiToken = options.apiToken || process.env.CLOUDFLARE_API_TOKEN;
  const apiKey = options.apiKey || process.env.CLOUDFLARE_API_KEY;
  const email = options.email || process.env.CLOUDFLARE_EMAIL;

  if (!options.dryRun && !apiToken && (!apiKey || !email)) {
    throw new Error(
      [
        "Cloudflare authentication credentials missing.",
        "Please configure one of the following in .env.local (gitignored):",
        "  1. CLOUDFLARE_API_TOKEN=... (Recommended — grant Zone -> Cache Purge -> Purge for webtoolseasy.com)",
        "  2. CLOUDFLARE_API_KEY=... and CLOUDFLARE_EMAIL=...",
      ].join("\n"),
    );
  }

  if (options.dryRun && !apiToken && (!apiKey || !email)) {
    console.log(
      "Note: No Cloudflare credentials configured; running dry-run preview without API requests.",
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (apiToken) {
    headers.Authorization = `Bearer ${apiToken}`;
  } else if (apiKey && email) {
    headers["X-Auth-Key"] = apiKey;
    headers["X-Auth-Email"] = email;
  }

  if (options.purgeAll) {
    if (!options.force) {
      throw new Error(
        "Purging everything requires the --force flag to prevent accidental zone-wide cache flush.",
      );
    }
    if (options.dryRun) {
      console.log(
        `[DRY RUN] Would purge EVERYTHING in Cloudflare zone: ${zoneId}`,
      );
      return { success: true, totalUrls: 0, purgedUrls: [], batchesCount: 0 };
    }

    console.log(`Purging EVERYTHING in Cloudflare zone ${zoneId}...`);
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ purge_everything: true }),
      },
    );

    const data = (await res.json()) as CloudflareApiResponse;
    if (!res.ok || !data.success) {
      const err =
        data.errors
          ?.map((e) => `[Code ${e.code ?? res.status}] ${e.message ?? "Error"}`)
          .join(", ") || res.statusText;
      throw new Error(`Cloudflare API purge_everything error: ${err}`);
    }

    console.log("Successfully purged entire zone cache from Cloudflare.");
    return { success: true, totalUrls: 0, purgedUrls: ["*"], batchesCount: 1 };
  }

  const urlSet = new Set<string>();

  if (options.includeCore) {
    for (const p of CORE_SITE_PATHS) {
      urlSet.add(normalizeUrl(p));
    }
  }

  for (const raw of options.urls || []) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const parts = trimmed.includes(",") ? trimmed.split(",") : [trimmed];
    for (const part of parts) {
      const norm = normalizeUrl(part);
      if (norm) urlSet.add(norm);
    }
  }

  for (const s of options.mediaSlugs || []) {
    for (const u of expandMediaUrls(s)) urlSet.add(u);
  }

  for (const s of options.toolSlugs || []) {
    for (const u of expandToolUrls(s)) urlSet.add(u);
  }

  if (options.filePath) {
    const resolvedPath = path.isAbsolute(options.filePath)
      ? options.filePath
      : path.join(process.cwd(), options.filePath);

    if (fs.existsSync(resolvedPath)) {
      const lines = fs.readFileSync(resolvedPath, "utf8").split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const norm = normalizeUrl(trimmed);
          if (norm) urlSet.add(norm);
        }
      }
    } else {
      console.warn(`Warning: URL file not found: ${resolvedPath}`);
    }
  }

  const finalUrls = Array.from(urlSet);
  if (finalUrls.length === 0) {
    console.log("No valid URLs provided to purge.");
    return { success: true, totalUrls: 0, purgedUrls: [], batchesCount: 0 };
  }

  console.log(`\n======================================================`);
  console.log(`CLOUDFLARE CACHE PURGE (Target URLs: ${finalUrls.length})`);
  console.log(`Zone ID: ${zoneId}`);
  console.log(`======================================================\n`);

  if (options.dryRun) {
    console.log("[DRY RUN MODE] The following URLs would be purged:");
    finalUrls.forEach((u, i) => console.log(`  ${i + 1}. ${u}`));
    return {
      success: true,
      totalUrls: finalUrls.length,
      purgedUrls: finalUrls,
      batchesCount: 0,
    };
  }

  const chunks: string[][] = [];
  for (let i = 0; i < finalUrls.length; i += CF_MAX_PURGE_CHUNK) {
    chunks.push(finalUrls.slice(i, i + CF_MAX_PURGE_CHUNK));
  }

  const allErrors: string[] = [];
  const purgedSuccessUrls: string[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    console.log(
      `Sending Batch [${i + 1}/${chunks.length}] (${chunk.length} URLs)...`,
    );

    try {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ files: chunk }),
        },
      );

      const data = (await res.json()) as CloudflareApiResponse;
      if (res.ok && data.success) {
        console.log(`  Batch ${i + 1} purged successfully.`);
        chunk.forEach((u) => purgedSuccessUrls.push(u));
      } else {
        const errorDetail =
          data.errors
            ?.map((e) => `[Code ${e.code ?? res.status}] ${e.message ?? "Error"}`)
            .join(", ") || res.statusText;
        console.error(`  Batch ${i + 1} failed: ${errorDetail}`);
        allErrors.push(`Batch ${i + 1}: ${errorDetail}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  Network error on batch ${i + 1}: ${msg}`);
      allErrors.push(`Batch ${i + 1}: ${msg}`);
    }

    if (i < chunks.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }

  console.log(`\n------------------------------------------------------`);
  console.log(
    `SUMMARY: ${purgedSuccessUrls.length}/${finalUrls.length} URLs purged successfully.`,
  );
  if (allErrors.length > 0) {
    console.error(`Errors encountered in ${allErrors.length} batch(es).`);
  }
  console.log(`------------------------------------------------------\n`);

  return {
    success: allErrors.length === 0,
    totalUrls: finalUrls.length,
    purgedUrls: purgedSuccessUrls,
    batchesCount: chunks.length,
    errors: allErrors.length > 0 ? allErrors : undefined,
  };
}

async function cli(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`
Cloudflare Cache Purge Tool for WebToolsEasy
============================================

Usage:
  npx tsx scripts/purge-cloudflare-cache.ts [options] <urls/paths...>
  npm run cf:purge -- [options] <urls/paths...>

Options:
  --core                      Purge flagship routes (/, /media, /tools, /blog, /sitemap.xml, ...)
  --media <slug>              Purge /media/<slug>, /media, and /sitemap.xml
  --tool <slug>               Purge /tools/<slug>, /tools, and /sitemap.xml
  --file <path>               Read URLs/paths to purge from a file (one per line)
  --all, --everything         Purge the entire Cloudflare zone cache (requires --force)
  --force                     Confirm destructive zone-wide purge
  --dry-run                   Preview resolved URLs without calling Cloudflare API
  --zone <zone_id>            Override Cloudflare Zone ID (default: ${DEFAULT_ZONE_ID})
  --token <api_token>         Override Cloudflare API Token
  --help, -h                  Show this help screen

Examples:
  npm run cf:purge -- --core
  npm run cf:purge -- --media compress-video-for-github
  npm run cf:purge -- / /media /sitemap.xml
  npm run cf:purge -- --dry-run --core
  npm run cf:purge -- --all --force

Authentication (.env.local):
  CLOUDFLARE_API_TOKEN=your_token_here   # Scope: Zone -> Cache Purge -> Purge (webtoolseasy.com)
`);
    return;
  }

  const options: CloudflarePurgeOptions = {
    urls: [],
    mediaSlugs: [],
    toolSlugs: [],
    includeCore: args.includes("--core"),
    purgeAll: args.includes("--all") || args.includes("--everything"),
    force: args.includes("--force"),
    dryRun: args.includes("--dry-run"),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--media" && args[i + 1]) {
      options.mediaSlugs!.push(args[i + 1]);
      i++;
    } else if (arg === "--tool" && args[i + 1]) {
      options.toolSlugs!.push(args[i + 1]);
      i++;
    } else if (arg === "--file" && args[i + 1]) {
      options.filePath = args[i + 1];
      i++;
    } else if (arg === "--zone" && args[i + 1]) {
      options.zoneId = args[i + 1];
      i++;
    } else if (arg === "--token" && args[i + 1]) {
      options.apiToken = args[i + 1];
      i++;
    } else if (!arg.startsWith("--") && !arg.startsWith("-")) {
      options.urls!.push(arg);
    }
  }

  try {
    const res = await purgeCloudflareCache(options);
    if (!res.success) {
      process.exit(1);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\nError: ${msg}\n`);
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("purge-cloudflare-cache.ts")) {
  cli();
}
