import type { Metadata } from "next";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title:
    "Media Studio — Trim, Compress, Crop 9:16 & Transcribe Video Offline",
  description:
    "In-browser WebCodecs video compressor, lossless packet trimmer, social aspect-ratio cropper, audio extractor, and private Whisper AI subtitle generator.",
  keywords: [
    "browser video editor offline",
    "webcodecs video trimmer",
    "video compressor no upload",
    "extract audio from video",
    "whisper subtitle generator",
  ],
  alternates: {
    canonical: `${hostname}/studio`,
  },
  openGraph: {
    title: "Media Studio — Hardware-Accelerated Browser Video Workbench",
    description:
      "Trim, crop, compress to target MB, convert MP3/WAV, create animated GIFs, and transcribe locally without uploading files.",
    url: `${hostname}/studio`,
    type: "website",
  },
  robots: "index, follow",
};

export default function StudioLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
