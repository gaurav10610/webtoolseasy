import { existsSync, readFileSync } from "fs";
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
const PROPERTY_ID = process.env.GA4_PROPERTY_ID || "343234064";

async function main() {
  if (!existsSync(KEY_FILE)) {
    throw new Error(`Missing service account key at ${KEY_FILE}`);
  }
  const creds = JSON.parse(readFileSync(KEY_FILE, "utf8"));
  const auth = new google.auth.JWT({
    email: creds.client_email,
    key: creds.private_key,
    scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
  });
  await auth.authorize();

  const data = google.analyticsdata({ version: "v1beta", auth });
  const property = `properties/${PROPERTY_ID}`;

  console.log(`=== GA4: webtoolseasy (${property}) — Last 90 Days ===`);

  const byChannel = await data.properties.runReport({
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
  });

  console.log("By Channel:");
  for (const r of byChannel.data.rows || []) {
    console.log(
      `  - ${r.dimensionValues?.[0].value}: sessions=${r.metricValues?.[0].value}, users=${r.metricValues?.[1].value}, views=${r.metricValues?.[2].value}, engRate=${(Number(r.metricValues?.[3].value || 0) * 100).toFixed(1)}%`,
    );
  }

  const topPages = await data.properties.runReport({
    property,
    requestBody: {
      dateRanges: [{ startDate: "90daysAgo", endDate: "yesterday" }],
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
      limit: 15,
    },
  });

  console.log("Top Pages:");
  for (const r of topPages.data.rows || []) {
    console.log(
      `  - ${r.dimensionValues?.[0].value} (pv=${r.metricValues?.[0].value}, u=${r.metricValues?.[1].value})`,
    );
  }
}

main().catch((e) => {
  console.error("GA4 ERROR:", e.message || e);
  process.exit(1);
});
