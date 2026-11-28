#!/usr/bin/env tsx
/**
 * WebToolsEasy Production Deployment Verification Tool
 *
 * Verifies production routes on https://webtoolseasy.com return HTTP 200
 * after Vercel deployment before running Cloudflare cache purge or indexing submissions.
 */

const BASE_URL = process.env.HOSTNAME || "https://webtoolseasy.com";
const TIMEOUT_MINUTES = 5;
const INTERVAL_SECONDS = 15;

const DEFAULT_URLS = [
  `${BASE_URL}/`,
  `${BASE_URL}/media`,
  `${BASE_URL}/media/compress-video-for-github`,
  `${BASE_URL}/tools`,
  `${BASE_URL}/blog`,
  `${BASE_URL}/sitemap.xml`,
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkUrl(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { "User-Agent": "WebToolsEasy-Deployment-Verifier/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const customUrls: string[] = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--url" && args[i + 1]) {
      customUrls.push(args[i + 1]);
      i++;
    } else if (!args[i].startsWith("--")) {
      customUrls.push(
        args[i].startsWith("http")
          ? args[i]
          : `${BASE_URL}${args[i].startsWith("/") ? "" : "/"}${args[i]}`,
      );
    }
  }

  const targetUrls = customUrls.length > 0 ? customUrls : DEFAULT_URLS;

  console.log("==========================================================");
  console.log("VERIFYING WEBTOOLSEASY PRODUCTION DEPLOYMENT IS LIVE");
  console.log("==========================================================\n");
  console.log(`Target URLs (${targetUrls.length}):`);
  targetUrls.forEach((u) => console.log(`  - ${u}`));

  const maxAttempts = Math.ceil((TIMEOUT_MINUTES * 60) / INTERVAL_SECONDS);
  const startTime = Date.now();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const elapsed = Math.round((Date.now() - startTime) / 1000);
    process.stdout.write(
      `[Attempt ${attempt}/${maxAttempts} | ${elapsed}s] Checking URLs... `,
    );

    const results = await Promise.all(targetUrls.map((u) => checkUrl(u)));
    if (results.every(Boolean)) {
      console.log("ALL TARGET URLs SERVING HTTP 200.");
      process.exit(0);
    }

    console.log("Not ready yet. Waiting...");
    if (attempt < maxAttempts) {
      await sleep(INTERVAL_SECONDS * 1000);
    }
  }

  console.error(
    `Timeout: Not all URLs returned HTTP 200 within ${TIMEOUT_MINUTES} minutes.`,
  );
  process.exit(1);
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
