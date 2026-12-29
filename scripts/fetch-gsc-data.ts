import { existsSync, readFileSync } from "fs";
import path from "path";
import { google } from "googleapis";

const KEY_FILE = path.join(
  process.cwd(),
  "indexing-api-project-486117-caa3059e6480.json",
);
const SITE_URL = process.env.GSC_SITE_URL || "sc-domain:webtoolseasy.com";

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function main() {
  if (!existsSync(KEY_FILE)) {
    throw new Error(`Missing service account key at ${KEY_FILE}`);
  }
  const creds = JSON.parse(readFileSync(KEY_FILE, "utf8"));
  const auth = new google.auth.JWT({
    email: creds.client_email,
    key: creds.private_key,
    scopes: ["https://www.googleapis.com/auth/webmasters.readonly"],
  });
  await auth.authorize();

  const webmasters = google.webmasters({ version: "v3", auth });
  const searchconsole = google.searchconsole({ version: "v1", auth });

  const endDate = isoDaysAgo(2);
  const startDate = isoDaysAgo(92);

  console.log(`=== GSC: ${SITE_URL} (${startDate} .. ${endDate}) ===`);

  const sm = await webmasters.sitemaps.list({ siteUrl: SITE_URL });
  for (const s of sm.data.sitemap || []) {
    console.log(
      `Sitemap: ${s.path} | lastDL=${s.lastDownloaded} | errs=${s.errors} | warns=${s.warnings} | contents=${JSON.stringify(s.contents)}`,
    );
  }

  const totals = await searchconsole.searchanalytics.query({
    siteUrl: SITE_URL,
    requestBody: { startDate, endDate, rowLimit: 1 },
  });
  const t = totals.data.rows?.[0];
  console.log(
    "90d Totals:",
    t
      ? `clicks=${t.clicks}, impr=${t.impressions}, ctr=${(t.ctr * 100).toFixed(2)}%, pos=${t.position.toFixed(1)}`
      : "NO DATA",
  );

  const topQ = await searchconsole.searchanalytics.query({
    siteUrl: SITE_URL,
    requestBody: { startDate, endDate, dimensions: ["query"], rowLimit: 15 },
  });
  console.log("Top Queries:");
  for (const r of topQ.data.rows || []) {
    console.log(`  - ${r.keys?.[0]} (c=${r.clicks}, i=${r.impressions}, p=${r.position?.toFixed(1)})`);
  }

  const topP = await searchconsole.searchanalytics.query({
    siteUrl: SITE_URL,
    requestBody: { startDate, endDate, dimensions: ["page"], rowLimit: 15 },
  });
  console.log("Top Pages:");
  for (const r of topP.data.rows || []) {
    console.log(`  - ${r.keys?.[0]} (c=${r.clicks}, i=${r.impressions}, p=${r.position?.toFixed(1)})`);
  }
}

main().catch((e) => {
  console.error("GSC ERROR:", e.message || e);
  process.exit(1);
});
