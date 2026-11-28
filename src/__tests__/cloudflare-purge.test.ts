import { describe, expect, it } from "vitest";
import {
  DEFAULT_HOST,
  expandMediaUrls,
  expandToolUrls,
  normalizeUrl,
  purgeCloudflareCache,
} from "../../scripts/purge-cloudflare-cache";

describe("Cloudflare Cache Purge CLI helpers", () => {
  it("normalizes relative paths and full URLs onto canonical host", () => {
    expect(normalizeUrl("/")).toBe(`${DEFAULT_HOST}/`);
    expect(normalizeUrl("media/compress-video-for-github")).toBe(
      `${DEFAULT_HOST}/media/compress-video-for-github`,
    );
    expect(normalizeUrl("https://webtoolseasy.com/sitemap.xml")).toBe(
      "https://webtoolseasy.com/sitemap.xml",
    );
  });

  it("expands media and tool slugs cleanly alongside directories and sitemap", () => {
    expect(expandMediaUrls("compress-video-for-github")).toEqual([
      `${DEFAULT_HOST}/media/compress-video-for-github`,
      `${DEFAULT_HOST}/media`,
      `${DEFAULT_HOST}/sitemap.xml`,
    ]);
    expect(expandToolUrls("video-compressor")).toEqual([
      `${DEFAULT_HOST}/tools/video-compressor`,
      `${DEFAULT_HOST}/tools`,
      `${DEFAULT_HOST}/sitemap.xml`,
    ]);
  });

  it("supports dry-run deduplication without requiring live API tokens", async () => {
    const res = await purgeCloudflareCache({
      zoneId: "test-zone-id",
      includeCore: true,
      mediaSlugs: ["compress-video-for-github"],
      urls: ["/media", "/media/compress-video-for-github"],
      dryRun: true,
    });

    expect(res.success).toBe(true);
    expect(res.batchesCount).toBe(0);
    expect(res.totalUrls).toBe(14);
    expect(res.purgedUrls).toContain(
      "https://webtoolseasy.com/media/compress-video-for-github",
    );
  });

  it("blocks live purge calls when CLOUDFLARE_ZONE_ID or token is omitted", async () => {
    const origZone = process.env.CLOUDFLARE_ZONE_ID;
    const origToken = process.env.CLOUDFLARE_API_TOKEN;
    delete process.env.CLOUDFLARE_ZONE_ID;
    delete process.env.CLOUDFLARE_API_TOKEN;

    try {
      await expect(
        purgeCloudflareCache({
          urls: ["/"],
          dryRun: false,
        }),
      ).rejects.toThrow(/Zone ID missing|credentials missing/i);
    } finally {
      if (origZone) process.env.CLOUDFLARE_ZONE_ID = origZone;
      if (origToken) process.env.CLOUDFLARE_API_TOKEN = origToken;
    }
  });

  it("blocks zone-wide purge without --force even when a token is provided", async () => {
    await expect(
      purgeCloudflareCache({
        zoneId: "test-zone-id",
        purgeAll: true,
        force: false,
        dryRun: true,
        apiToken: "dummy-token",
      }),
    ).rejects.toThrow("--force");
  });
});
