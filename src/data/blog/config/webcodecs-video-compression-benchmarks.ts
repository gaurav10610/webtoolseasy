import { BlogConfig, BlogIds, BlogCategory } from "@/types/blog-config";
import { Metadata } from "next";

const navigationUrl = "/blog/webcodecs-video-compression-benchmarks";
const pageTitle =
  "How WebCodecs Hits Exact 9.5 MB & 19 MB Video Targets in the Browser (Zero Upload)";
const pageDescription =
  "How WebCodecs hits exact 9.5 MB (GitHub) & 19 MB (Discord) video targets in-browser: bitrate math, 2026 platform limits, and browser support.";
const imageUrl = `${process.env.SCREENSHOTS_BASE_URL || "/screenshots"}/home.png`;
const keywords = [
  "webcodecs video compression",
  "compress video under 10mb github",
  "compress video for discord 20mb",
  "target size video bitrate formula",
  "mediabunny vs ffmpeg wasm",
  "zero upload video compressor",
  "local whisper captions",
  "browser video encoder",
];

export const metadata: Metadata = {
  alternates: {
    canonical: `${process.env.HOSTNAME || "https://webtoolseasy.com"}${navigationUrl}`,
  },
  title: pageTitle,
  description: pageDescription,
  keywords: keywords.join(", "),
  metadataBase: new URL(
    process.env.NODE_ENV === "development"
      ? "http://localhost:3000"
      : "https://webtoolseasy.com",
  ),
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon_48.png", sizes: "48x48" },
      { url: "/favicon_512.png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: "/favicon.png",
  },
  openGraph: {
    title: pageTitle,
    type: "article",
    url: `${process.env.HOSTNAME || "https://webtoolseasy.com"}${navigationUrl}`,
    description: pageDescription,
    siteName: "WebToolsEasy",
    images: [
      {
        url: imageUrl,
        secureUrl: imageUrl,
        width: 1200,
        height: 630,
        alt: pageTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@webtoolseasy",
    title: pageTitle,
    description: pageDescription,
    images: [imageUrl],
  },
  authors: {
    name: "Gaurav Kumar Yadav",
  },
  robots: "index, follow",
};

export const blogConfig: BlogConfig = {
  blogId: BlogIds.WEBCODECS_VIDEO_COMPRESSION_BENCHMARKS,
  title: pageTitle,
  slug: "webcodecs-video-compression-benchmarks",
  excerpt:
    "How to reliably hit exact platform caps (GitHub 10 MB, Discord 20 MB, Gmail/Outlook 25 MB MIME-safe) locally inside a browser tab using WebCodecs, 6% muxing headroom math, and offline Whisper AI captions.",
  category: BlogCategory.TUTORIALS,
  tags: keywords,
  author: {
    name: "Gaurav Kumar Yadav",
    gender: "M",
  },
  publishedAt: "2026-12-29T18:00:00.000Z",
  updatedAt: "2026-12-29T18:00:00.000Z",
  readingTimeMinutes: 7,
  isFeatured: true,
  isDisabled: false,
  relatedPosts: [
    BlogIds.OFFLINE_WEB_TOOLS_GUIDE,
    BlogIds.PRIVATE_IMAGE_COMPRESSION_GUIDE,
  ],
  contentFile: "webcodecs-video-compression-benchmarks.md",
  metadata,
};
