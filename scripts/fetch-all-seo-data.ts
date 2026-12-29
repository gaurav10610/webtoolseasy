import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { google } from "googleapis";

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

const KEY_FILE = path.join(
  process.cwd(),
  "indexing-api-project-486117-caa3059e6480.json",
);
const GSC_SITE_URL = process.env.GSC_SITE_URL || "sc-domain:webtoolseasy.com";
const BING_SITE_URL = process.env.BING_SITE_URL || "https://webtoolseasy.com/";
const GA4_PROPERTY_ID = process.env.GA4_PROPERTY_ID || "343234064";
const BING_API_KEY = process.env.BING_WEBMASTER_API_KEY?.trim();
const CLARITY_TOKEN = process.env.CLARITY_API_TOKEN?.trim();

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function fetchGSC() {
  if (!existsSync(KEY_FILE)) return { error: `Missing ${KEY_FILE}` };
  const creds = JSON.parse(readFileSync(KEY_FILE, "utf8"));
  const auth = new google.auth.JWT({
    email: creds.client_email,
    key: creds.private_key,
    scopes: ["https://www.googleapis.com/auth/webmasters.readonly"],
  });
  await auth.authorize();

  const wm = google.webmasters({ version: "v3", auth });
  const sc = google.searchconsole({ version: "v1", auth });
  const startDate = isoDaysAgo(92);
  const endDate = isoDaysAgo(2);

  const [sitemaps, totals, topQueries, topPages] = await Promise.all([
    wm.sitemaps.list({ siteUrl: GSC_SITE_URL }),
    sc.searchanalytics.query({
      siteUrl: GSC_SITE_URL,
      requestBody: { startDate, endDate, rowLimit: 1 },
    }),
    sc.searchanalytics.query({
      siteUrl: GSC_SITE_URL,
      requestBody: { startDate, endDate, dimensions: ["query"], rowLimit: 25 },
    }),
    sc.searchanalytics.query({
      siteUrl: GSC_SITE_URL,
      requestBody: { startDate, endDate, dimensions: ["page"], rowLimit: 25 },
    }),
  ]);

  return {
    siteUrl: GSC_SITE_URL,
    window: { startDate, endDate },
    sitemaps: sitemaps.data.sitemap || [],
    totals: totals.data.rows?.[0] || null,
    topQueries: topQueries.data.rows || [],
    topPages: topPages.data.rows || [],
  };
}

async function fetchBing() {
  if (!BING_API_KEY) return { error: "Missing BING_WEBMASTER_API_KEY in .env.local" };
  const call = async (ep: string) => {
    const r = await fetch(
      `https://ssl.bing.com/webmaster/api.svc/json/${ep}?siteUrl=${encodeURIComponent(BING_SITE_URL)}&apikey=${encodeURIComponent(BING_API_KEY)}`,
    );
    if (!r.ok) throw new Error(`${ep} HTTP ${r.status}`);
    return (await r.json()) as { d?: Record<string, unknown>[] };
  };

  const [rts, crawl, queries, feeds] = await Promise.all([
    call("GetRankAndTrafficStats"),
    call("GetCrawlStats"),
    call("GetQueryStats"),
    call("GetFeeds"),
  ]);

  const rtRows = rts.d || [];
  return {
    siteUrl: BING_SITE_URL,
    totalClicks: rtRows.reduce((a, b) => a + Number(b.Clicks || 0), 0),
    totalImpressions: rtRows.reduce((a, b) => a + Number(b.Impressions || 0), 0),
    daysTracked: rtRows.length,
    latestCrawl: (crawl.d || []).slice(-1)[0] || null,
    queryRowsCount: (queries.d || []).length,
    topQueries: (queries.d || []).slice(0, 25),
    feeds: feeds.d || [],
  };
}

async function fetchGA4() {
  if (!existsSync(KEY_FILE)) return { error: `Missing ${KEY_FILE}` };
  const creds = JSON.parse(readFileSync(KEY_FILE, "utf8"));
  const auth = new google.auth.JWT({
    email: creds.client_email,
    key: creds.private_key,
    scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
  });
  await auth.authorize();

  const data = google.analyticsdata({ version: "v1beta", auth });
  const property = `properties/${GA4_PROPERTY_ID}`;

  const [byChannel, topPages] = await Promise.all([
    data.properties.runReport({
      property,
      requestBody: {
        dateRanges: [{ startDate: "90daysAgo", endDate: "yesterday" }],
        dimensions: [{ name: "sessionDefaultChannelGroup" }],
        metrics: [
          { name: "sessions" },
          { name: "activeUsers" },
          { name: "screenPageViews" },
          { name: "engagementRate" },
        ],
      },
    }),
    data.properties.runReport({
      property,
      requestBody: {
        dateRanges: [{ startDate: "90daysAgo", endDate: "yesterday" }],
        dimensions: [{ name: "pagePath" }],
        metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
        limit: 25,
      },
    }),
  ]);

  return {
    property,
    byChannel: byChannel.data.rows || [],
    topPages: topPages.data.rows || [],
  };
}

async function fetchClarity() {
  if (!CLARITY_TOKEN) {
    return { skipped: "No CLARITY_API_TOKEN in .env.local (optional)" };
  }
  const r = await fetch(
    "https://www.clarity.ms/export-data/api/v1/project-live-insights?numOfDays=3&dimension1=OS",
    { headers: { Authorization: `Bearer ${CLARITY_TOKEN}` } },
  );
  if (!r.ok) return { error: `Clarity HTTP ${r.status}` };
  return { insights: await r.json() };
}

async function main() {
  const fetchedAt = new Date().toISOString();
  const dateStamp = fetchedAt.slice(0, 10);

  console.log(`Fetching SEO & Analytics snapshot for webtoolseasy.com (${dateStamp})...`);
  const [gsc, bing, ga4, clarity] = await Promise.all([
    fetchGSC().catch((e) => ({ error: String(e.message || e) })),
    fetchBing().catch((e) => ({ error: String(e.message || e) })),
    fetchGA4().catch((e) => ({ error: String(e.message || e) })),
    fetchClarity().catch((e) => ({ error: String(e.message || e) })),
  ]);

  const outDir = path.join(process.cwd(), "reports", "seo");
  mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `snapshot-${dateStamp}.json`);
  writeFileSync(
    outPath,
    JSON.stringify({ fetchedAt, gsc, bing, ga4, clarity }, null, 2),
    "utf8",
  );

  console.log(`Saved snapshot -> ${outPath}`);
  console.log(
    "Summary:",
    JSON.stringify({
      gsc: "error" in gsc ? gsc.error : gsc.totals,
      bing:
        "error" in bing
          ? bing.error
          : { clicks: bing.totalClicks, impr: bing.totalImpressions, inIndex: bing.latestCrawl?.InIndex },
      ga4: "error" in ga4 ? ga4.error : `${ga4.byChannel.length} channels`,
      clarity: "skipped" in clarity ? clarity.skipped : "error" in clarity ? clarity.error : "OK",
    }),
  );
}

main().catch((e) => {
  console.error("FATAL:", e.message || e);
  process.exit(1);
});
