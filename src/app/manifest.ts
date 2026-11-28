import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WebToolsEasy — Zero-Upload Browser Media Studio & Utilities",
    short_name: "WebToolsEasy",
    description:
      "Compress videos for Discord/WhatsApp/Gmail, trim & crop 9:16 Reels, generate private AI Whisper captions, transfer gigabytes P2P, and run 110+ browser tools locally.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [
      {
        src: "/favicon_48.png",
        sizes: "48x48",
        type: "image/png",
      },
      {
        src: "/favicon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/favicon_512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    categories: ["utilities", "multimedia", "productivity", "developer tools"],
  };
}
