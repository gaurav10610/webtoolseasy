import { google } from "googleapis";
import fs from "fs";
import path from "path";
import {
  getAllUrlsFromSitemap,
  loadGoogleServiceAccountFromEnv,
  loadLocalEnvFiles,
} from "./indexing-utils";
import { newToolsUrls } from "./new-tools-urls";

loadLocalEnvFiles();

const key = loadGoogleServiceAccountFromEnv();
if (!key) {
  console.warn(
    "No Google service account provided. Set GOOGLE_SERVICE_ACCOUNT_PATH or GOOGLE_SERVICE_ACCOUNT_JSON in .env.local to enable Google Indexing API.",
  );
}

// Load URLs from new-tools-urls.ts
const getNewToolsUrls = (): string[] => {
  try {
    return newToolsUrls.map((item) => item.url);
  } catch (e) {
    console.warn("No new tools URLs found or error reading file:", e);
    return [];
  }
};

// Clear URLs from new-tools-urls.ts after indexing
const clearNewToolsUrls = (): void => {
  try {
    const newToolsPath = path.join(__dirname, "new-tools-urls.ts");
    const emptyContent = `export interface NewToolUrl {
  url: string;
  createdAt: string;
}

export const newToolsUrls: NewToolUrl[] = [];
`;
    fs.writeFileSync(newToolsPath, emptyContent, "utf8");
    console.log("Cleared new tools URLs from config file");
  } catch (e) {
    console.error("Error clearing new tools URLs:", e);
  }
};

const updatedUrls: string[] = getNewToolsUrls();

export const indexUrlsInGoogle = () => {
  if (!key) {
    console.error(
      "Google service account key not available; skipping Google indexing.",
    );
    return;
  }

  const jwtClient = new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ["https://www.googleapis.com/auth/indexing"],
  });

  jwtClient.authorize(async function (err, tokens) {
    if (err) {
      console.log(err);
      return;
    }
    if (!tokens) {
      console.log("Tokens are undefined");
      return;
    }

    let urlsToIndex: string[];

    if (process.env.INDEX_ALL_URLS === "true") {
      urlsToIndex = await getAllUrlsFromSitemap();
    } else {
      urlsToIndex = updatedUrls;
    }

    console.log(`Submitting ${urlsToIndex.length} URLs to Google Indexing API...`);
    for (const urlToIndex of urlsToIndex) {
      try {
        const response = await fetch(
          "https://indexing.googleapis.com/v3/urlNotifications:publish",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${tokens.access_token || ""}`,
            },
            body: JSON.stringify({
              url: urlToIndex,
              type: "URL_UPDATED",
            }),
          },
        );
        const data = await response.json();
        if (response.ok) {
          console.log(`✓ [Google Indexing] ${urlToIndex}`);
        } else {
          console.warn(`⚠ [Google Indexing] ${urlToIndex}:`, response.status, data);
        }
        // Small delay to respect Google API quota and rate limits
        await new Promise((resolve) => setTimeout(resolve, 80));
      } catch (err: unknown) {
        console.error(`✗ [Google Indexing Error] ${urlToIndex}:`, err);
      }
    }

    // Clear URLs after Google indexing (if not indexing all URLs)
    if (urlsToIndex.length > 0 && process.env.INDEX_ALL_URLS !== "true") {
      clearNewToolsUrls();
    }
  });
};

const indexUrlsInIndexNow = async () => {
  let urlsToIndex: string[];

  if (process.env.INDEX_ALL_URLS === "true") {
    urlsToIndex = await getAllUrlsFromSitemap();
  } else {
    urlsToIndex = updatedUrls;
  }

  const indexNowApiKey =
    process.env.INDEXNOW_API_KEY || "baec1387a4304900bdcac22c4ce740ba";
  const host = process.env.INDEXNOW_HOST || "webtoolseasy.com";

  const keyLocation = `https://${host}/${indexNowApiKey}.txt`;

  if (!urlsToIndex || urlsToIndex.length === 0) {
    console.error("No URLs to index");
    return;
  }

  console.log("Indexing URLs in IndexNow:", urlsToIndex);

  const payload = {
    host,
    key: indexNowApiKey,
    keyLocation,
    urlList: urlsToIndex,
  };

  try {
    const response = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.statusText}`);
    }
    console.log("URLs submitted successfully");

    // Clear URLs after successful indexing
    if (urlsToIndex.length > 0 && process.env.INDEX_ALL_URLS !== "true") {
      clearNewToolsUrls();
    }
  } catch (error) {
    console.error("Error indexing URLs:", error);
  }
};

indexUrlsInIndexNow().then(() => {
  indexUrlsInGoogle();
});
