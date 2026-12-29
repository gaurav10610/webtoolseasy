import { existsSync, readFileSync } from "fs";
import path from "path";

function loadEnvLocal() {
  const file = path.join(process.cwd(), ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#") || !t.includes("=")) continue;
    const eq = t.indexOf("=");
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

async function callBing(endpoint: string, siteUrl: string, apiKey: string) {
  const url =
    `https://ssl.bing.com/webmaster/api.svc/json/${endpoint}` +
    `?siteUrl=${encodeURIComponent(siteUrl)}&apikey=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${endpoint} HTTP ${res.status}`);
  return (await res.json()) as { d?: Record<string, unknown>[] };
}

async function main() {
  const apiKey = process.env.BING_WEBMASTER_API_KEY?.trim();
  const siteUrl = process.env.BING_SITE_URL?.trim() || "https://webtoolseasy.com/";
  if (!apiKey) {
    throw new Error("Missing BING_WEBMASTER_API_KEY in .env.local");
  }

  console.log(`=== Bing Webmaster: ${siteUrl} ===`);
  const [rts, crawl, queries, feeds] = await Promise.all([
    callBing("GetRankAndTrafficStats", siteUrl, apiKey),
    callBing("GetCrawlStats", siteUrl, apiKey),
    callBing("GetQueryStats", siteUrl, apiKey),
    callBing("GetFeeds", siteUrl, apiKey),
  ]);

  const rtRows = rts.d || [];
  const clicks = rtRows.reduce((a, b) => a + Number(b.Clicks || 0), 0);
  const impr = rtRows.reduce((a, b) => a + Number(b.Impressions || 0), 0);
  console.log(`Rank & Traffic: days=${rtRows.length}, totalClicks=${clicks}, totalImpr=${impr}`);

  const latestCrawl = (crawl.d || []).slice(-1)[0];
  if (latestCrawl) {
    console.log(
      `Latest Crawl: inIndex=${latestCrawl.InIndex}, crawled=${latestCrawl.CrawledPages}, code2xx=${latestCrawl.Code2xx}, code4xx=${latestCrawl.Code4xx}, code5xx=${latestCrawl.Code5xx}, inLinks=${latestCrawl.InLinks}`,
    );
  }

  console.log(`Query Stats (${(queries.d || []).length} rows), top 10:`);
  for (const q of (queries.d || []).slice(0, 10)) {
    console.log(`  - ${q.Query} (c=${q.Clicks}, i=${q.Impressions}, p=${q.AvgImpressionPosition})`);
  }

  console.log("Feeds:", JSON.stringify(feeds.d || []));
}

main().catch((e) => {
  console.error("BING ERROR:", e.message || e);
  process.exit(1);
});
