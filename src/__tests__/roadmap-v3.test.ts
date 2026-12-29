import { describe, expect, it } from "vitest";
import { findActiveCaption } from "@/lib/media-studio/overlayRenderer";
import { detectMediaCapabilities } from "@/lib/media-studio/capabilities";
import { getEnvIceServers } from "@/lib/p2p/iceServers";
import { isDatabaseConfigured } from "@/lib/db/pool";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { getAllSitemapUrls, getAllSitemapEntries } from "@/data/sitemapUrls";

describe("Roadmap v3 core helpers", () => {
  it("matches active Whisper caption segment cleanly", () => {
    const segs = [
      { id: 1, start: 0, end: 2.5, text: "Hello world" },
      { id: 2, start: 2.6, end: 5.0, text: "Second line" },
    ];
    expect(findActiveCaption(segs, 1.2)?.text).toBe("Hello world");
    expect(findActiveCaption(segs, 2.55)).toBeNull();
    expect(findActiveCaption(segs, 3.0)?.text).toBe("Second line");
  });

  it("handles capability detection safely in non-browser SSR environment", () => {
    const caps = detectMediaCapabilities();
    expect(caps.hasWebCodecsFull).toBe(true);
    expect(caps.warning).toBeNull();
  });

  it("returns default STUN servers without TURN env vars", () => {
    const servers = getEnvIceServers();
    expect(servers.length).toBeGreaterThanOrEqual(2);
    expect(servers.some((s) => String(s.urls).includes("cloudflare"))).toBe(true);
  });

  it("reports database unconfigured cleanly when DATABASE_URL is absent", () => {
    const prev = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    expect(isDatabaseConfigured()).toBe(false);
    if (prev !== undefined) process.env.DATABASE_URL = prev;
  });

  it("trackEvent is a safe no-op outside browser", () => {
    expect(() => trackEvent("studio_compress_ok", { format: "mp4" })).not.toThrow();
  });

  it("sitemap includes legal pages and restored text-editor while excluding /s and redirects", () => {
    const urls = getAllSitemapUrls();
    expect(urls).toContain("https://webtoolseasy.com/privacy");
    expect(urls).toContain("https://webtoolseasy.com/terms");
    expect(urls).toContain("https://webtoolseasy.com/about");
    expect(urls).toContain("https://webtoolseasy.com/contact");
    expect(urls).toContain("https://webtoolseasy.com/abuse");
    expect(urls).toContain("https://webtoolseasy.com/tools/text-editor");
    expect(urls).toContain("https://webtoolseasy.com/tools/webcam-recorder");
    expect(urls).not.toContain("https://webtoolseasy.com/s");
    expect(urls).not.toContain("https://webtoolseasy.com/tools/fraction-calculator");

    const entries = getAllSitemapEntries();
    const dates = new Set(entries.map((e) => String(e.lastModified)));
    expect(dates.size).toBeGreaterThan(1);
  });
});
