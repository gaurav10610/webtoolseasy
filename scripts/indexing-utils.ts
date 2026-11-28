import fs from "fs";
import path from "path";
import { getAllSitemapUrls } from "../src/data/sitemapUrls";

export const getAllUrlsFromSitemap = async (): Promise<string[]> => {
  return getAllSitemapUrls();
};

/**
 * Loads environment variables from local .env files if not already set in process.env.
 */
export function loadLocalEnvFiles(): void {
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

export interface GoogleServiceAccount {
  client_email: string;
  private_key: string;
  [k: string]: unknown;
}

/**
 * Loads a Google Service Account credential from GOOGLE_SERVICE_ACCOUNT_JSON or
 * GOOGLE_SERVICE_ACCOUNT_PATH configured in the environment (for example .env.local).
 */
export function loadGoogleServiceAccountFromEnv():
  | GoogleServiceAccount
  | undefined {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    try {
      return JSON.parse(
        process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
      ) as GoogleServiceAccount;
    } catch (e) {
      console.error("Failed to parse GOOGLE_SERVICE_ACCOUNT_JSON:", e);
      return undefined;
    }
  }

  if (process.env.GOOGLE_SERVICE_ACCOUNT_PATH) {
    try {
      const resolved = path.resolve(process.env.GOOGLE_SERVICE_ACCOUNT_PATH);
      const raw = fs.readFileSync(resolved, "utf8");
      return JSON.parse(raw) as GoogleServiceAccount;
    } catch (e) {
      console.error("Failed to read GOOGLE_SERVICE_ACCOUNT_PATH:", e);
      return undefined;
    }
  }

  return undefined;
}
