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

async function main() {
  const token = process.env.CLARITY_API_TOKEN?.trim();
  if (!token) {
    console.error(
      "Missing CLARITY_API_TOKEN in .env.local.\n" +
        "Create a WebToolsEasy project at https://clarity.microsoft.com/projects, " +
        "generate an API token under Settings -> Data export, and add CLARITY_API_TOKEN=<token> to .env.local.",
    );
    process.exit(1);
  }

  const res = await fetch(
    "https://www.clarity.ms/export-data/api/v1/project-live-insights?numOfDays=3&dimension1=OS",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );
  if (!res.ok) {
    throw new Error(`Clarity API HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const data = await res.json();
  console.log("=== Microsoft Clarity (Last 3 Days) ===");
  console.log(JSON.stringify(data, null, 2));
}

main().catch((e) => {
  console.error("CLARITY ERROR:", e.message || e);
  process.exit(1);
});
