import { describe, expect, it } from "vitest";
import {
  calculateTargetCompressionPlan,
  computeAspectCropRect,
  fitDimensionsEven,
  segmentsToSrt,
  segmentsToTxt,
  segmentsToVtt,
} from "@/lib/media-studio/bitrate";
import {
  getPresetSpecs,
  MEDIA_SEO_PRESETS,
  PLATFORM_SIZE_PRESETS,
} from "@/lib/media-studio/presets";
import { getAllSitemapUrls } from "@/data/sitemapUrls";
import {
  decryptWtePackage,
  encryptBlobToWtePackage,
} from "@/lib/share/cryptoShare";

describe("Media Studio bitrate & geometry planner", () => {
  it("computes safe bitrate budget and even dimensions under Discord 9.5 MB cap", () => {
    const plan = calculateTargetCompressionPlan({
      targetSizeMb: 9.5,
      durationSeconds: 30,
      sourceWidth: 1920,
      sourceHeight: 1080,
      hasAudio: true,
      keepAudio: true,
    });

    expect(plan.scaledWidth % 2).toBe(0);
    expect(plan.scaledHeight % 2).toBe(0);
    expect(plan.audioBitrateBps).toBe(128_000);
    expect(plan.videoBitrateBps).toBeGreaterThan(1_500_000);
    const projectedBytes =
      ((plan.videoBitrateBps + plan.audioBitrateBps) * 30) / 8;
    expect(projectedBytes).toBeLessThan(9.5 * 1024 * 1024);
  });

  it("steps down resolution automatically on tight budgets", () => {
    const plan = calculateTargetCompressionPlan({
      targetSizeMb: 9.5,
      durationSeconds: 300, // 5 min video
      sourceWidth: 1920,
      sourceHeight: 1080,
      hasAudio: true,
      keepAudio: true,
    });

    expect(plan.recommendedMaxDimension).toBeLessThanOrEqual(480);
    expect(plan.scaledWidth).toBeLessThanOrEqual(480);
    expect(plan.warning).toBeTruthy();
  });

  it("never exceeds source bitrate when source file is already below target cap", () => {
    const plan = calculateTargetCompressionPlan({
      targetSizeMb: 9.5,
      durationSeconds: 4,
      sourceWidth: 640,
      sourceHeight: 360,
      hasAudio: true,
      keepAudio: true,
      sourceFileSizeBytes: 470_000, // 465 KB
    });

    const sourceBps = (470_000 * 8) / 4;
    expect(plan.videoBitrateBps + plan.audioBitrateBps).toBeLessThan(sourceBps);
    expect(plan.warning).toContain("already under 9.5 MB");
  });

  it("enforces even pixel dimensions across aspect ratio crops", () => {
    const vertical = computeAspectCropRect(1920, 1080, "9:16", 0.5, 0.5);
    expect(vertical).toBeDefined();
    expect(vertical!.width % 2).toBe(0);
    expect(vertical!.height % 2).toBe(0);
    expect(vertical!.height).toBe(1080);
    expect(vertical!.left).toBeGreaterThan(0);

    const square = computeAspectCropRect(1280, 720, "1:1", 0, 0);
    expect(square).toEqual({ left: 0, top: 0, width: 720, height: 720 });
  });

  it("keeps fitted dimensions even", () => {
    const res = fitDimensionsEven(1921, 1081, 1280);
    expect(res.width % 2).toBe(0);
    expect(res.height % 2).toBe(0);
  });
});

describe("Subtitle serializers (SRT / VTT / TXT)", () => {
  const sampleSegments = [
    { id: 1, start: 0, end: 2.5, text: "Hello from WebToolsEasy" },
    { id: 2, start: 2.5, end: 5.125, text: "Zero upload captions." },
  ];

  it("generates valid SRT timestamps with comma decimal", () => {
    const srt = segmentsToSrt(sampleSegments);
    expect(srt).toContain("1\n00:00:00,000 --> 00:00:02,500\nHello from WebToolsEasy");
    expect(srt).toContain("2\n00:00:02,500 --> 00:00:05,125\nZero upload captions.");
  });

  it("generates valid WebVTT with WEBVTT header and dot decimal", () => {
    const vtt = segmentsToVtt(sampleSegments);
    expect(vtt.startsWith("WEBVTT\n\n")).toBe(true);
    expect(vtt).toContain("00:00:02.500 --> 00:00:05.125");
  });

  it("joins plain transcript text cleanly", () => {
    expect(segmentsToTxt(sampleSegments)).toBe(
      "Hello from WebToolsEasy Zero upload captions.",
    );
  });
});

describe("Zero-Knowledge WebCrypto AES-256-GCM .wte envelope", () => {
  it("encrypts and decrypts payloads byte-for-byte and fails on wrong keys", async () => {
    const payloadText = "Sensitive Media Buffer 0123456789ABCDEF".repeat(50);
    const originalBlob = new Blob([payloadText], { type: "text/plain" });

    const { packageBlob, keyString, header } = await encryptBlobToWtePackage({
      blob: originalBlob,
      filename: "secret-clip.txt",
      mimeType: "text/plain",
      chunkSize: 256,
    });

    expect(header.chunkCount).toBeGreaterThan(1);

    const decrypted = await decryptWtePackage({
      packageBlob,
      keyString,
    });

    expect(decrypted.header.name).toBe("secret-clip.txt");
    expect(await decrypted.blob.text()).toBe(payloadText);

    const wrongKey = "A".repeat(43);
    await expect(
      decryptWtePackage({ packageBlob, keyString: wrongKey }),
    ).rejects.toThrow();
  });
});

describe("Programmatic SEO Presets & Sitemap integrity", () => {
  it("exposes verified quick-target platform presets accurately", () => {
    expect(PLATFORM_SIZE_PRESETS.length).toBeGreaterThanOrEqual(5);
    const byId = new Map(PLATFORM_SIZE_PRESETS.map((p) => [p.id, p]));
    expect(byId.get("github")?.targetMb).toBe(9.5);
    expect(byId.get("gmail")?.targetMb).toBe(18);
    expect(byId.get("discord")?.targetMb).toBe(19);
  });

  it("contains >= 30 valid unique SEO preset routes with clean metadata and technical specs", () => {
    expect(MEDIA_SEO_PRESETS.length).toBeGreaterThanOrEqual(30);
    const slugSet = new Set(MEDIA_SEO_PRESETS.map((p) => p.slug));
    expect(slugSet.size).toBe(MEDIA_SEO_PRESETS.length);

    for (const preset of MEDIA_SEO_PRESETS) {
      expect(preset.metaDescription.length).toBeLessThanOrEqual(165);
      expect(preset.howToSteps.length).toBeGreaterThanOrEqual(3);
      expect(preset.faqs.length).toBeGreaterThanOrEqual(1);
      expect(getPresetSpecs(preset).length).toBeGreaterThanOrEqual(3);
      for (const rel of preset.relatedSlugs) {
        expect(slugSet.has(rel)).toBe(true);
      }
    }
  });

  it("includes canonical Studio, Media Presets, Tools, Category & Blog URLs cleanly in sitemap", () => {
    const urls = getAllSitemapUrls();
    expect(urls.length).toBeGreaterThan(120);
    expect(urls).toContain("https://webtoolseasy.com/");
    expect(urls).toContain("https://webtoolseasy.com/media");
    expect(urls).toContain("https://webtoolseasy.com/media/compress-video-for-discord");
    expect(urls).toContain("https://webtoolseasy.com/media/compress-video-for-github");
    expect(urls).toContain("https://webtoolseasy.com/media/compress-video-for-outlook");
    expect(urls).toContain("https://webtoolseasy.com/tools");
    expect(urls).toContain("https://webtoolseasy.com/tools/video-compressor");
    expect(urls).toContain("https://webtoolseasy.com/tools/category/dev-tools");
    expect(urls).toContain("https://webtoolseasy.com/blog/offline-web-tools-guide");
    expect(urls).not.toContain("https://webtoolseasy.com/tools/bmi-calculator");
    expect(urls).not.toContain("https://webtoolseasy.com/tools/base64-decode");
  });
});
