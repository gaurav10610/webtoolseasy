import { MediaStudioApp } from "@/components/studio/MediaStudioApp";
import { StudioLandingSections } from "@/components/studio/StudioLandingSections";
import {
  StructuredData,
  generateBreadcrumbSchema,
  generateSoftwareApplicationSchema,
} from "@/components/structuredData";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export default function StudioPage() {
  const schemas: Array<Record<string, unknown>> = [
    generateBreadcrumbSchema({
      items: [
        { name: "Home", url: hostname },
        { name: "Media Studio", url: `${hostname}/studio` },
      ],
    }),
    generateSoftwareApplicationSchema({
      name: "WebToolsEasy Browser Media Studio",
      url: `${hostname}/studio`,
      description:
        "Zero-upload WebCodecs video trimming, compression, cropping, audio extraction, and local AI Whisper transcription.",
      applicationCategory: "MultimediaApplication",
      keywords: [
        "browser video editor",
        "webcodecs video trimmer",
        "extract audio mp3 wav",
        "whisper offline subtitles",
      ],
      features: [
        "Stream-Copy Fast Trimming & Remux",
        "16:9, 9:16, 1:1, 4:5 Framing & Crop",
        "Target-Size Video Compression",
        "MP3 / WAV / M4A / Opus Extraction + AI Whisper",
      ],
    }),
  ];

  return (
    <>
      {schemas.map((schema, i) => (
        <StructuredData key={`studio-schema-${i}`} data={schema} />
      ))}
      <div className="space-y-6">
        <section className="mx-auto max-w-6xl px-4 pt-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Browser Media Studio &mdash; Trim, Crop, Compress &amp; Transcribe
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Powered by Mediabunny WebCodecs hardware pipelines and background Whisper AI Workers. Every frame and audio sample stays strictly on your device.
          </p>
        </section>
        <MediaStudioApp defaultTab="trim" />
        <StudioLandingSections compact />
      </div>
    </>
  );
}
