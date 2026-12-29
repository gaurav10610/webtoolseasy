import type { AspectCropPreset } from "./bitrate";

export type StudioTabId = "compress" | "trim" | "audio-ai" | "gif-frames";
export type VideoOutputFormat = "mp4" | "webm" | "mov";
export type AudioOutputFormat = "mp3" | "wav" | "m4a" | "opus";

export interface PlatformSizePreset {
  id: string;
  label: string;
  shortLabel: string;
  targetMb: number;
  limitNote: string;
  badge: string;
}

export const PLATFORM_SIZE_PRESETS: PlatformSizePreset[] = [
  {
    id: "github",
    label: "GitHub PR / Issue (9.5 MB)",
    shortLabel: "GitHub 9.5 MB",
    targetMb: 9.5,
    limitNote: "Fits GitHub's strict 10 MB PR/issue cap (.mp4/.mov only)",
    badge: "10 MB Cap",
  },
  {
    id: "whatsapp",
    label: "WhatsApp HD (15.5 MB)",
    shortLabel: "WhatsApp 15.5 MB",
    targetMb: 15.5,
    limitNote: "Fast mobile delivery (Document mode supports 2 GB)",
    badge: "HD Target",
  },
  {
    id: "gmail",
    label: "Gmail MIME-Safe (18 MB)",
    shortLabel: "Gmail 18 MB",
    targetMb: 18,
    limitNote: "Stays under 25 MB after ~35% Base64 MIME expansion",
    badge: "25 MB MIME",
  },
  {
    id: "discord",
    label: "Discord Free (19 MB)",
    shortLabel: "Discord 19 MB",
    targetMb: 19,
    limitNote: "Fits Discord Free's 20 MB cap (Nitro Basic 50 MB / Nitro 1 GB)",
    badge: "20 MB Cap",
  },
  {
    id: "slack",
    label: "50 MB Upload / Nitro Basic & LMS (48 MB)",
    shortLabel: "50 MB Cap (48 MB)",
    targetMb: 48,
    limitNote: "Under 50 MB limits (Discord Nitro Basic, Canvas LMS & portals; Slack allows 1 GB/file)",
    badge: "50 MB Cap",
  },
];

export type MediaSeoCategory =
  | "compress"
  | "trim-crop"
  | "convert"
  | "audio-ai"
  | "share";

export interface MediaPresetSpec {
  label: string;
  value: string;
}

export interface MediaSeoPreset {
  slug: string;
  title: string;
  h1: string;
  subtitle: string;
  metaDescription: string;
  keywords: string[];
  badge: string;
  category: MediaSeoCategory;
  initialTab: StudioTabId;
  defaultPlatformId?: string;
  targetSizeMb?: number;
  defaultVideoFormat?: VideoOutputFormat;
  defaultAudioFormat?: AudioOutputFormat;
  defaultAspectRatio?: AspectCropPreset;
  defaultMuteAudio?: boolean;
  defaultCopyMode?: boolean;
  benchmarkNote: string;
  specs?: MediaPresetSpec[];
  howToSteps: Array<{ name: string; text: string }>;
  faqs: Array<{ question: string; answer: string }>;
  relatedSlugs: string[];
  legacyToolHref: string;
  legacyToolLabel: string;
}

export const MEDIA_SEO_PRESETS: MediaSeoPreset[] = [
  {
    slug: "compress-video-for-discord",
    title: "Compress Video for Discord Under 20 MB Free (No Upload)",
    h1: "Compress Video for Discord Under 20 MB",
    subtitle:
      "Target 19 MB automatically for Discord Free's 20 MB cap (or switch to 9.5 MB for webhooks/strict servers). WebCodecs hardware speed, zero uploads.",
    metaDescription:
      "Shrink any MP4, MOV, or WebM clip under Discord's 20 MB free upload limit locally in your browser. WebCodecs speed, zero uploads, crisp audio.",
    keywords: [
      "compress video for discord",
      "discord video compressor 20mb",
      "discord free upload limit video",
      "shrink video under 10mb discord",
    ],
    badge: "Discord 19 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "discord",
    targetSizeMb: 19,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Reserves 6% MP4 container headroom below Discord Free's 20 MB ceiling and adapts resolution only if video bitrate drops too low — keeping 60 fps gameplay clips sharp.",
    specs: [
      { label: "Discord Free Tier Limit", value: "20 MB per file (doubled from legacy 10 MB cap)" },
      { label: "Nitro Basic / Nitro Caps", value: "50 MB (use 48 MB Slack preset) / 1 GB" },
      { label: "Recommended Studio Target", value: "19 MB (type 9.5 MB manually for webhooks/bots)" },
      { label: "Output Codec & Container", value: "H.264 / AVC + AAC audio in Fast-Start MP4" },
      { label: "Processing & Privacy", value: "100% client-side WebCodecs hardware encode" },
    ],
    howToSteps: [
      {
        name: "Drop your gaming or screen recording",
        text: "Select any MP4, MOV, MKV, or WebM clip. Nothing is uploaded — decoding happens locally on your device.",
      },
      {
        name: "Keep the 19 MB Discord Free preset",
        text: "The planner computes exact video bitrate from your clip duration minus audio budget so output lands safely below 20 MB.",
      },
      {
        name: "Preview side-by-side and export",
        text: "Verify Before vs After clarity and save your Fast-Start MP4 or share directly via DropStream P2P for 100 MB+ raw clips.",
      },
    ],
    faqs: [
      {
        question: "What is Discord's free video upload size limit?",
        answer:
          "Discord increased the free upload ceiling from 10 MB to 20 MB per file (Nitro Basic allows 50 MB and Nitro allows 1 GB). Targeting 19 MB leaves 1 MB headroom for MP4 muxing variance.",
      },
      {
        question: "Can I still target 10 MB for Discord webhooks or strict servers?",
        answer:
          "Yes — select GitHub 9.5 MB or type 9.5 into Custom Target Limit to lock the output cleanly under 10 MB.",
      },
      {
        question: "Does this upload my gameplay clip to any server?",
        answer:
          "No. Mediabunny and WebCodecs encode every frame locally on your GPU/CPU inside the browser tab.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-github",
      "compress-video-under-10mb",
      "trim-video-without-reencoding",
      "video-to-gif-converter",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-whatsapp",
    title: "Compress Video for WhatsApp HD Free (15.5 MB Target)",
    h1: "Compress Video for WhatsApp HD",
    subtitle:
      "Pre-optimize H.264/AAC MP4 clips to 15.5 MB for fast WhatsApp chat & Status previews without muddy server re-encoding (or use Document mode for up to 2 GB).",
    metaDescription:
      "Pre-compress MP4 or iPhone MOV clips to 15.5 MB for crisp WhatsApp chat and Status playback offline in your browser. Zero server uploads.",
    keywords: [
      "compress video for whatsapp",
      "whatsapp video compressor 16mb",
      "reduce iphone video size for whatsapp",
      "shrink video for whatsapp status",
    ],
    badge: "WhatsApp 15.5 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "whatsapp",
    targetSizeMb: 15.5,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Standard WhatsApp gallery sends cap inline media at 100 MB and aggressively downscale large files to 480p/720p; exporting a clean 15.5 MB Fast-Start H.264 MP4 keeps uploads fast and avoids visual blockiness.",
    specs: [
      { label: "Inline Gallery Cap vs Sweet Spot", value: "100 MB platform cap; 15.5 MB avoids heavy re-compression" },
      { label: "Uncompressed File Alternative", value: "Send as Document inside WhatsApp for up to 2 GB" },
      { label: "Recommended Aspect & Codec", value: "H.264 High/Main + AAC audio, even pixel dimensions" },
      { label: "Processing & Privacy", value: "100% on-device WebCodecs (personal videos stay offline)" },
    ],
    howToSteps: [
      {
        name: "Choose your video file",
        text: "Open any iPhone MOV, Android MP4, or screen capture directly from your phone or desktop.",
      },
      {
        name: "Apply WhatsApp 15.5 MB target",
        text: "Optionally trim extra seconds or keep full length while locking output to a mobile-friendly 15.5 MB.",
      },
      {
        name: "Download compressed MP4",
        text: "Send in WhatsApp chat/Status — or send uncompressed files up to 2 GB using WhatsApp Document attachment.",
      },
    ],
    faqs: [
      {
        question: "Why does WhatsApp still cap standard vs Document video sizes differently?",
        answer:
          "WhatsApp accepts up to 100 MB through the inline Gallery picker (though it often downscales bitrate heavily) and up to 2 GB uncompressed when attached as a Document. Pre-shrinking to 15.5 MB H.264 MP4 gives instant cellular delivery and clean Status playback.",
      },
      {
        question: "Does it work with iPhone HEVC MOV videos?",
        answer:
          "Yes, when your browser supports HEVC WebCodecs decoding (Safari, Chrome with hardware decoder, Edge), it converts directly to crisp standard MP4.",
      },
    ],
    relatedSlugs: [
      "compress-iphone-mov-video",
      "compress-video-for-discord",
      "crop-video-for-tiktok-reels",
      "trim-video-without-reencoding",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-gmail",
    title: "Compress Video for Gmail Attachment Free (18 MB MIME-Safe)",
    h1: "Compress Video for Gmail Attachment (MIME-Safe)",
    subtitle:
      "Target 18 MB raw so Gmail's +35% Base64 MIME encoding still lands safely below the 25 MB attachment ceiling — skipping automatic Google Drive conversion.",
    metaDescription:
      "Shrink videos to 18 MB so Gmail's 25 MB limit is respected after Base64 MIME overhead. Hardware WebCodecs speed, zero uploads.",
    keywords: [
      "compress video for gmail",
      "gmail 25mb attachment limit video",
      "base64 mime email video size",
      "shrink mp4 for gmail attachment",
    ],
    badge: "Gmail 18 MB MIME",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "gmail",
    targetSizeMb: 18,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Email attachments are encoded as Base64 MIME text, expanding a raw MP4 by ~33–37%: an 18 MB MP4 becomes ~24.3 MB on the wire, whereas a 20–24 MB MP4 overflows 25 MB and forces a Google Drive link.",
    specs: [
      { label: "Gmail Direct Attachment Cap", value: "25 MB encoded MIME (Workspace Enterprise Plus up to 50 MB)" },
      { label: "Base64 MIME Expansion Overhead", value: "+33% to +37% (18 MB raw ≈ 24.3 MB MIME payload)" },
      { label: "Safe Binary Source Target", value: "18 MB (avoids auto Drive-link fallback)" },
      { label: "Confidential Oversize Option", value: "Zero-knowledge AES-256-GCM link / DropStream P2P" },
    ],
    howToSteps: [
      {
        name: "Load the video you want to email",
        text: "Drop an oversized screen recording or camera clip into the studio.",
      },
      {
        name: "Keep the 18 MB MIME-Safe target",
        text: "Mute mic audio if unnecessary on long walkthroughs to boost screen text clarity under 18 MB.",
      },
      {
        name: "Attach directly in Gmail or share P2P",
        text: "Stay safely below Gmail's 25 MB encoded ceiling — or send gigabytes untouched via AES-GCM Encrypted Share.",
      },
    ],
    faqs: [
      {
        question: "Why does Gmail reject a 24 MB MP4 and force a Google Drive link?",
        answer:
          "SMTP/MIME Base64 encoding inflates binary attachments by roughly 33–37%. A 24 MB raw video balloons to ~32 MB in transmission, exceeding Gmail's 25 MB cap. Targeting 18 MB keeps the encoded payload around 24.3 MB.",
      },
      {
        question: "What if my video is 1 GB and cannot shrink to 18 MB cleanly?",
        answer:
          "Use the built-in zero-knowledge Encrypted Share / DropStream P2P link directly from the studio with zero cloud quality loss.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-outlook",
      "compress-video-for-email",
      "compress-video-under-25mb",
      "send-large-video-privately",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-slack",
    title: "Compress Video for Slack & 50 MB Workspaces Free (No Upload)",
    h1: "Compress Video for Slack & 50 MB Portals",
    subtitle:
      "Shrink product demos and confidential bug recordings to 48 MB offline for fast playback and 50 MB portal caps (note: Slack itself allows up to 1 GB per file across plans).",
    metaDescription:
      "Compress confidential engineering demos and QA videos under 50 MB for Slack privately in-browser. WebCodecs speed, zero upload.",
    keywords: [
      "compress video for slack",
      "reduce screen recording size for slack",
      "compress video under 50mb",
      "private video compressor offline",
    ],
    badge: "Slack 48 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "slack",
    targetSizeMb: 48,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Preserves sharp UI fonts and cursor movement at 1080p for product walkthroughs while stripping bloated OBS/QuickTime bitrates safely under 50 MB.",
    specs: [
      { label: "Recommended Workspace Target", value: "48 MB MP4 (reliable inline playback)" },
      { label: "Audio Track Option", value: "One-click Mute strips unneeded mic tracks for crisp UI text" },
      { label: "Enterprise Data Confidentiality", value: "100% air-gapped browser decode/encode (zero cloud)" },
      { label: "Container & Seek", value: "H.264 Fast-Start MP4 with AAC stereo" },
    ],
    howToSteps: [
      {
        name: "Drop internal demo or bug capture",
        text: "Works locally inside your browser — NDA recordings never leave your machine.",
      },
      {
        name: "Select Slack 48 MB target",
        text: "Trim dead intro/outro seconds to boost crispness across the important portion.",
      },
      {
        name: "Download & post to Slack",
        text: "Instant inline Slack player compatibility with H.264 Fast-Start MP4.",
      },
    ],
    faqs: [
      {
        question: "Is it safe for confidential work screen recordings?",
        answer:
          "Yes. Zero bytes of your recording are transmitted to external APIs or cloud buckets during compression.",
      },
      {
        question: "Does it strip unneeded microphone noise?",
        answer:
          "You can toggle Mute Audio with one click if the recording is purely visual UI feedback.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-github",
      "compress-video-under-50mb",
      "compress-video-for-gmail",
      "trim-video-without-reencoding",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-email",
    title: "Compress Video for Email Attachment Free (15 MB MIME-Safe)",
    h1: "Compress Video for Email (Gmail, Outlook & Apple Mail)",
    subtitle:
      "Shrink videos to 15 MB binary size so Outlook.com (20 MB), Gmail (25 MB), and Yahoo Mail accept them even after +35% Base64 MIME overhead.",
    metaDescription:
      "Compress any video to 15 MB so Gmail (25 MB) and Outlook (20 MB) accept attachments after MIME Base64 expansion. Fast browser WebCodecs.",
    keywords: [
      "compress video for email",
      "email video size reducer",
      "shrink video for outlook attachment",
      "compress mp4 for email free",
    ],
    badge: "Email 15 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "gmail",
    targetSizeMb: 15,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Accounts for ~35% Base64 MIME email encoding overhead (15 MB raw ≈ 20.2 MB on the wire), preventing bounce errors across Outlook, Gmail, and corporate relays.",
    specs: [
      { label: "Outlook.com / Gmail Caps", value: "20 MB personal Outlook / 25 MB Gmail MIME ceiling" },
      { label: "Microsoft 365 Exchange Default", value: "35 MB default organization limit" },
      { label: "Recommended Binary Size", value: "14.5–15 MB raw (stays ~20 MB encoded)" },
      { label: "Oversize Encrypted Alternative", value: "AES-256-GCM .wte package or live P2P transfer" },
    ],
    howToSteps: [
      {
        name: "Open video in studio",
        text: "Drop MP4, MOV, WebM, or MKV from your device.",
      },
      {
        name: "Lock MIME-safe 15 MB target",
        text: "Trim intro/outro fluff or raise to 18 MB if sending strictly Gmail-to-Gmail.",
      },
      {
        name: "Attach cleanly without bounce",
        text: "Download Fast-Start H.264 MP4 or share raw footage encrypted via `/drop`.",
      },
    ],
    faqs: [
      {
        question: "Why target 15 MB instead of 24 MB for email attachments?",
        answer:
          "Outlook.com caps direct attachments at 20 MB and Base64 MIME encoding adds ~35% size overhead. A 15 MB binary file transmits cleanly under 20–21 MB across Outlook, Yahoo, and Gmail.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-outlook",
      "compress-video-for-gmail",
      "compress-video-under-25mb",
      "send-large-video-privately",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-github",
    title: "Compress Video for GitHub PR & Issues Under 10 MB (.MP4 / .MOV)",
    h1: "Compress Screen Recording for GitHub PRs Under 10 MB",
    subtitle:
      "Fix GitHub's strict 10 MB PR/issue upload ceiling and convert unsupported WebM/MKV captures into crisp 9.5 MB H.264 MP4 with optional audio strip.",
    metaDescription:
      "Compress screen recordings under GitHub's strict 10 MB PR upload limit & convert WebM/MKV to allowed H.264 MP4 offline in your browser.",
    keywords: [
      "compress video for github",
      "github pull request video 10mb limit",
      "webm to mp4 for github issue",
      "shrink screen recording github pr",
    ],
    badge: "GitHub 9.5 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "github",
    targetSizeMb: 9.5,
    defaultVideoFormat: "mp4",
    defaultMuteAudio: true,
    benchmarkNote:
      "GitHub Issues and Pull Requests reject files over 10 MB and reject `.mkv` and `.webm` containers; muting unneeded mic audio allocates 100% of bitrate to crisp UI text under 9.5 MB.",
    specs: [
      { label: "GitHub Issue / PR Video Ceiling", value: "10 MB strict limit (free & standard accounts)" },
      { label: "Accepted Video Extensions", value: ".mp4 and .mov ONLY (.mkv and .webm are rejected)" },
      { label: "Audio Track Default", value: "Muted by default to save ~128 kbps for crisp UI text" },
      { label: "Sharpness Optimization", value: "Auto steps to 720p for long captures when bits/px drops" },
    ],
    howToSteps: [
      {
        name: "Drop your screen capture",
        text: "Supports MP4, MOV, Loom/Chrome WebM, or OBS MKV recordings offline.",
      },
      {
        name: "Keep GitHub 9.5 MB + Audio Muted",
        text: "Redirect audio bitrate straight into sharp UI text, or uncheck Mute Audio if voiceover is needed.",
      },
      {
        name: "Drag output .MP4 into GitHub PR",
        text: "Lands safely below 10 MB in universally rendered H.264 MP4.",
      },
    ],
    faqs: [
      {
        question: "Why does GitHub reject my Chrome/OBS `.webm` or `.mkv` video?",
        answer:
          "GitHub comment fields only accept `.mp4` and `.mov` video attachments under 10 MB. Converting directly to H.264 MP4 here resolves both format and size limits at once.",
      },
      {
        question: "Should I mute audio or use 720p for bug reproduction clips?",
        answer:
          "Yes — muting mic audio saves ~1 MB per minute, and dropping 4K/1440p Retina desktop recordings to 720p keeps UI text noticeably sharper under 10 MB.",
      },
    ],
    relatedSlugs: [
      "compress-video-under-10mb",
      "webm-to-mp4-converter",
      "mkv-to-mp4-online",
      "video-to-gif-converter",
    ],
    legacyToolHref: "/tools/screen-recorder",
    legacyToolLabel: "Browser Screen Recorder",
  },
  {
    slug: "compress-video-for-outlook",
    title: "Compress Video for Outlook Email Under 20 MB (14.5 MB MIME-Safe)",
    h1: "Compress Video for Outlook Attachment (MIME-Safe)",
    subtitle:
      "Avoid Outlook.com 20 MB & Exchange bounce errors by targeting 14.5 MB raw MP4 before SMTP Base64 MIME overhead expands the attachment.",
    metaDescription:
      "Shrink videos to 14.5 MB so Outlook.com (20 MB) and Exchange accept email attachments cleanly after +35% Base64 MIME encoding overhead.",
    keywords: [
      "compress video for outlook",
      "outlook 20mb attachment limit",
      "shrink video outlook email",
      "compress mp4 for microsoft 365",
    ],
    badge: "Outlook 14.5 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "gmail",
    targetSizeMb: 14.5,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Outlook.com rejects attachments over 20 MB total MIME payload; keeping your compressed MP4 at 14.5 MB produces ~19.5 MB encoded with Base64 headers.",
    specs: [
      { label: "Outlook.com Personal Limit", value: "20 MB per email (14.5 MB binary stays below cap)" },
      { label: "Microsoft 365 / Exchange Limit", value: "35 MB default organization limit (varies 1–150 MB)" },
      { label: "Base64 MIME Wire Size", value: "14.5 MB raw × ~1.35 ≈ 19.6 MB MIME" },
      { label: "Enterprise Privacy", value: "Zero server uploads — runs locally inside your browser" },
    ],
    howToSteps: [
      {
        name: "Select MP4, MOV, or MKV",
        text: "Corporate clips never touch third-party upload servers.",
      },
      {
        name: "Compress to 14.5 MB",
        text: "Auto-balances H.264 video bitrate and AAC audio for reliable Outlook delivery.",
      },
      {
        name: "Attach to Outlook",
        text: "Fits under both Outlook.com 20 MB and Exchange caps cleanly.",
      },
    ],
    faqs: [
      {
        question: "Why does Outlook reject my 17 MB video?",
        answer:
          "SMTP Base64 encoding expands binary files by ~33–37%, pushing a 17 MB MP4 to ~23 MB and triggering Outlook.com's 20 MB rejection. Targeting 14.5 MB avoids this.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-gmail",
      "compress-video-for-email",
      "compress-video-for-slack",
      "send-large-video-privately",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-under-10mb",
    title: "Compress Video Under 10 MB Online Free - Exact Target Size",
    h1: "Compress Video Under 10 MB Exact Target",
    subtitle:
      "Hit sub-10 MB file size accurately for GitHub PRs, webhooks, Jira, bug trackers, and strict upload forms.",
    metaDescription:
      "Reduce any MP4, MOV, or WebM video under 10 MB without uploading files to a server. Exact bitrate calculation via WebCodecs.",
    keywords: [
      "compress video under 10mb",
      "compress video to 10mb github",
      "reduce mp4 under 10mb",
    ],
    badge: "9.5 MB Target",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "github",
    targetSizeMb: 9.5,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Built for strict 10 MB caps including GitHub Pull Requests, Discord webhooks, Jira, and customer support portals.",
    specs: [
      { label: "Strict Binary Target", value: "9.5 MB MP4 (0.5 MB mux safety buffer)" },
      { label: "Adaptive Resolution Scaling", value: "Auto steps to 720p/480p when bits/pixel drops" },
      { label: "Optional Audio Boost", value: "Mute audio to grant video tracks +128 kbps clarity" },
    ],
    howToSteps: [
      {
        name: "Select video",
        text: "Load any screen capture or video file directly from disk.",
      },
      {
        name: "Use 9.5 MB target",
        text: "Bitrate & adaptive resolution are tuned automatically for your duration.",
      },
      {
        name: "Download compressed file",
        text: "Upload cleanly to GitHub PRs, webhooks, or Jira.",
      },
    ],
    faqs: [
      {
        question: "Does this work for GitHub PR video attachments?",
        answer:
          "Yes! GitHub caps issue/PR videos at 10 MB and accepts .mp4/.mov only — both handled automatically by this preset.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-github",
      "compress-video-for-discord",
      "compress-video-under-25mb",
      "video-to-gif-converter",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-under-25mb",
    title: "Compress Video Under 25 MB Free Without Watermark",
    h1: "Compress Video Under 25 MB",
    subtitle:
      "Predictable H.264 MP4 compression running at hardware speed inside Chrome, Safari, Edge, and Firefox (or switch to 18 MB for raw-binary Gmail MIME).",
    metaDescription:
      "Compress MP4, MOV, or MKV videos under 25 MB privately in your browser. Zero upload latency, no watermarks.",
    keywords: [
      "compress video under 25mb",
      "reduce video to 25mb",
      "compress mp4 under 25mb online",
    ],
    badge: "Under 25 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "gmail",
    targetSizeMb: 18,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Defaults to 18 MB binary so SMTP Base64 MIME overhead (~35%) keeps email attachments below 25 MB; bump slider to 24 MB for web upload forms.",
    specs: [
      { label: "Email MIME Safe Binary", value: "18 MB default (lands ~24.3 MB after Base64 encoding)" },
      { label: "Direct Web Form Uploads", value: "Raise slider to 24–24.5 MB for HTTP multipart portals" },
      { label: "Hardware Encoding", value: "Zero-upload WebCodecs H.264 / AVC + AAC" },
    ],
    howToSteps: [
      { name: "Drop file", text: "Choose any large video." },
      { name: "Use 18 MB MIME-safe or 24 MB target", text: "Automatic bitrate planner computes exact bytes locally." },
      { name: "Save MP4", text: "Preview before/after quality and download." },
    ],
    faqs: [
      {
        question: "Are there daily limits or watermarks?",
        answer: "None at all. Compress unlimited files with zero branding.",
      },
      {
        question: "Should I pick 18 MB or 24 MB for a 25 MB portal?",
        answer:
          "Use 18 MB for email attachments (Base64 MIME encoding inflates binaries by ~35%). For normal HTTPS browser uploads (which don't Base64 encode), slide the target to 24 MB.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-gmail",
      "compress-video-for-outlook",
      "compress-video-under-10mb",
      "compress-video-under-50mb",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-under-50mb",
    title: "Compress Video Under 50 MB Free Online (Zero Upload)",
    h1: "Compress Video Under 50 MB",
    subtitle:
      "Keep crisp 1080p detail for Discord Nitro Basic, Slack workspaces, LMS coursework, and portal uploads under 50 MB.",
    metaDescription:
      "Shrink videos under 50 MB for Discord Nitro Basic, Slack, Canvas LMS, and cloud portals offline in your browser.",
    keywords: [
      "compress video under 50mb",
      "shrink mp4 under 50mb",
      "50mb video compressor online",
    ],
    badge: "48 MB Target",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "slack",
    targetSizeMb: 48,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Tailored for Discord Nitro Basic (50 MB), Slack, Google Workspace Enterprise Plus email, and Canvas LMS submissions.",
    howToSteps: [
      { name: "Load clip", text: "Select your recording locally." },
      { name: "Run 48 MB pass", text: "Hardware WebCodecs shrinks size quickly." },
      { name: "Export", text: "Download fast-start MP4." },
    ],
    faqs: [
      {
        question: "How fast is 48 MB compression?",
        answer:
          "Because WebCodecs uses your device hardware encoder directly, encoding typically runs faster than real-time video playback.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-slack",
      "compress-video-for-discord",
      "compress-video-under-25mb",
      "reduce-mp4-file-size",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-iphone-mov-video",
    title: "Compress iPhone MOV Video Free - Fix HEVC Lag & Convert to MP4",
    h1: "Compress iPhone MOV (HEVC) to Compact MP4",
    subtitle:
      "Convert 10-bit HEVC (H.265) and variable-frame-rate iPhone camera roll MOV clips into smooth, universal H.264 MP4 privately on-device.",
    metaDescription:
      "Shrink huge iPhone HEVC MOV videos to universal H.264 MP4 offline in your browser. Fixes Windows/Premiere lag and portrait rotation with zero uploads.",
    keywords: [
      "compress iphone mov video",
      "iphone hevc mov to mp4",
      "reduce iphone video size",
      "fix choppy iphone mov premiere",
    ],
    badge: "MOV HEVC -> MP4",
    category: "compress",
    initialTab: "compress",
    targetSizeMb: 18,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "iPhones record QuickTime MOV in 10-bit HEVC (H.265) with Variable Frame Rate (VFR), causing Windows, Android, and editing timelines to lag or reject files; transcoding to H.264 MP4 solves compatibility everywhere while baking rotation metadata cleanly.",
    specs: [
      { label: "iPhone Native Format", value: "QuickTime .mov using HEVC (H.265) / Variable Frame Rate" },
      { label: "Universal Export Output", value: "Constant-compatible H.264 / AVC + AAC .mp4" },
      { label: "Portrait Rotation Handling", value: "Auto-applies QuickTime display matrix during encode" },
      { label: "Camera Tip for Future Shoots", value: "iPhone Settings → Camera → Formats → Most Compatible" },
    ],
    howToSteps: [
      { name: "Pick iPhone MOV", text: "Load directly from Files or Photos — private videos never upload." },
      { name: "Choose size target or Quality mode", text: "Shrink to 9.5 MB (GitHub), 15.5 MB (WhatsApp), 18 MB (Gmail), or 19 MB (Discord)." },
      { name: "Save H.264 MP4", text: "Plays cleanly on Windows, Android, Premiere Pro, and web browsers." },
    ],
    faqs: [
      {
        question: "Why do iPhone MOV files glitch or lag in Windows and editors?",
        answer:
          "Modern iPhones default to 10-bit High Efficiency (HEVC/H.265) with variable frame rate in .mov containers. Transcoding to H.264 MP4 ensures universal playback. For future shoots, set iPhone Settings -> Camera -> Formats -> Most Compatible.",
      },
      {
        question: "Does it fix upside-down or rotated iPhone videos?",
        answer:
          "Yes, Mediabunny reads iPhone display matrix rotation metadata accurately during decode and crop/scale.",
      },
    ],
    relatedSlugs: [
      "mov-to-mp4-online",
      "compress-video-for-whatsapp",
      "compress-video-for-gmail",
      "compress-video-for-discord",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "reduce-mp4-file-size",
    title: "Reduce MP4 File Size Online Free - Target MB or Quality Mode",
    h1: "Reduce MP4 File Size Offline",
    subtitle:
      "Precision MP4 compression with custom MB slider, resolution scaling, and audio bitrate optimization.",
    metaDescription:
      "Reduce MP4 file size in your browser with exact target MB or quality presets. Zero file uploads, WebCodecs hardware speed.",
    keywords: [
      "reduce mp4 file size",
      "shrink mp4 size free",
      "mp4 compressor online offline",
    ],
    badge: "MP4 Shrinker",
    category: "compress",
    initialTab: "compress",
    targetSizeMb: 15.5,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Real WebCodecs rate control instead of slow single-threaded JS WASM fallback.",
    howToSteps: [
      { name: "Select MP4", text: "No upload time — reads locally." },
      { name: "Dial target MB or resolution", text: "Slide custom MB or pick 1080p/720p/480p." },
      { name: "Export", text: "Compare byte reduction before downloading." },
    ],
    faqs: [
      {
        question: "How much smaller can an MP4 get?",
        answer:
          "Uncompressed screen recordings and high-bitrate camera clips routinely shrink 60%–90% while remaining sharp.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-discord",
      "compress-video-for-gmail",
      "trim-video-without-reencoding",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "trim-video-without-reencoding",
    title: "Trim Video Without Re-Encoding Online Free (Instant Keyframe Cut)",
    h1: "Trim & Cut Video Fast Without Quality Loss",
    subtitle:
      "Set exact Start and End timestamps and prefer lossless packet stream-copy when no resize/crop is needed.",
    metaDescription:
      "Trim and cut MP4, MOV, WebM, or MKV videos instantly in your browser. Prefers stream copy to avoid generational quality loss.",
    keywords: [
      "trim video without reencoding",
      "lossless video cutter online",
      "cut mp4 online fast",
      "trim video offline",
    ],
    badge: "Smart Stream-Copy",
    category: "trim-crop",
    initialTab: "trim",
    defaultCopyMode: true,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Uses Mediabunny copy: preferred mode when keeping original resolution/codec, remuxing packets directly at near-disk speed.",
    howToSteps: [
      { name: "Drop video", text: "Instant seek preview with interactive player." },
      { name: "Set In / Out trim points", text: "Type exact seconds or click 'Set Start / End' at playhead." },
      { name: "Export trimmed clip", text: "Stream-copies compatible tracks without re-encoding artifacts." },
    ],
    faqs: [
      {
        question: "When does it re-encode vs stream-copy?",
        answer:
          "If output container and codec match without cropping, resizing, rotating, or flipping, Mediabunny preserves original packets quickly. Otherwise it performs a clean WebCodecs encode.",
      },
    ],
    relatedSlugs: [
      "cut-video-for-youtube-shorts",
      "remove-audio-from-video",
      "compress-video-for-discord",
    ],
    legacyToolHref: "/tools/video-editor",
    legacyToolLabel: "Classic Video Editor Tool",
  },
  {
    slug: "cut-video-for-youtube-shorts",
    title: "Cut & Crop Video for YouTube Shorts (9:16 Vertical Online Free)",
    h1: "Cut & Reframe Video for YouTube Shorts (9:16)",
    subtitle:
      "Turn 16:9 widescreen videos into punchy 9:16 vertical clips with horizontal pan framing and under-60s trimming.",
    metaDescription:
      "Crop landscape videos into 9:16 vertical format for YouTube Shorts directly in your browser. Trim highlights, export crisp MP4.",
    keywords: [
      "cut video for youtube shorts",
      "crop 16:9 to 9:16 online",
      "vertical video converter browser",
    ],
    badge: "9:16 Vertical",
    category: "trim-crop",
    initialTab: "trim",
    defaultAspectRatio: "9:16",
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Center/pan 9:16 crop box runs inside hardware WebCodecs pipeline with live overlay preview.",
    howToSteps: [
      { name: "Load landscape clip", text: "Any 16:9 tutorial, podcast, or gameplay video." },
      { name: "Adjust 9:16 crop & trim", text: "Slide horizontal pan focus on the subject and trim under 60s." },
      { name: "Export Shorts MP4", text: "Download crisp vertical 1080x1920 or 720x1280 video." },
    ],
    faqs: [
      {
        question: "Does it add watermarks?",
        answer: "Never — clean 9:16 MP4 ready for YouTube Studio upload.",
      },
    ],
    relatedSlugs: [
      "crop-video-for-tiktok-reels",
      "crop-video-square-instagram",
      "transcribe-video-to-srt-offline",
    ],
    legacyToolHref: "/tools/video-editor",
    legacyToolLabel: "Classic Video Editor Tool",
  },
  {
    slug: "crop-video-for-tiktok-reels",
    title: "Crop Video for TikTok & Instagram Reels (9:16 Online Free)",
    h1: "Crop & Resize Video for TikTok & Reels",
    subtitle:
      "Reframe landscape footage to 9:16 vertical with subject pan alignment and crisp audio.",
    metaDescription:
      "Convert horizontal MP4 or MOV videos into 9:16 TikTok & Instagram Reels online with zero uploads and instant framing preview.",
    keywords: [
      "crop video for tiktok",
      "crop video for instagram reels",
      "9:16 video cropper online",
    ],
    badge: "9:16 Reels / TikTok",
    category: "trim-crop",
    initialTab: "trim",
    defaultAspectRatio: "9:16",
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Even-pixel WebCodecs crop prevents green edge lines common in naive canvas recorders.",
    howToSteps: [
      { name: "Load video", text: "Upload from phone or computer locally." },
      { name: "Frame 9:16 box", text: "Shift X pan slider onto speaker or action." },
      { name: "Export", text: "Also generate .SRT captions via AI Whisper tab if needed!" },
    ],
    faqs: [
      {
        question: "Can I create captions for TikTok/Reels too?",
        answer:
          "Yes! Switch directly to the Audio & AI Whisper tab to generate timestamped .SRT subtitles completely offline.",
      },
    ],
    relatedSlugs: [
      "cut-video-for-youtube-shorts",
      "transcribe-video-to-srt-offline",
      "crop-video-square-instagram",
    ],
    legacyToolHref: "/tools/video-editor",
    legacyToolLabel: "Classic Video Editor Tool",
  },
  {
    slug: "crop-video-square-instagram",
    title: "Crop Video to 1:1 Square Online Free - Instagram Feed Ready",
    h1: "Crop Video to 1:1 Square Format",
    subtitle:
      "Frame horizontal or vertical footage neatly into 1:1 square or 4:5 portrait ratios for social feeds.",
    metaDescription:
      "Crop MP4, MOV, or WebM videos to 1:1 square or 4:5 portrait ratio free in your browser. Live crop overlay, no watermarks.",
    keywords: [
      "crop video square 1:1",
      "square video maker online",
      "4:5 instagram video cropper",
    ],
    badge: "1:1 Square",
    category: "trim-crop",
    initialTab: "trim",
    defaultAspectRatio: "1:1",
    defaultVideoFormat: "mp4",
    benchmarkNote: "One-click switch between 1:1 Square and 4:5 Portrait feed ratios.",
    howToSteps: [
      { name: "Drop clip", text: "Supports widescreen or tall clips." },
      { name: "Pick 1:1 or 4:5", text: "Drag pan position cleanly." },
      { name: "Save MP4", text: "Download zero-watermark square clip." },
    ],
    faqs: [
      {
        question: "Can I crop to 4:5 Instagram portrait instead?",
        answer: "Yes, select 4:5 right alongside 1:1 in the Aspect Ratio selector.",
      },
    ],
    relatedSlugs: [
      "crop-video-for-tiktok-reels",
      "cut-video-for-youtube-shorts",
      "trim-video-without-reencoding",
    ],
    legacyToolHref: "/tools/video-editor",
    legacyToolLabel: "Classic Video Editor Tool",
  },
  {
    slug: "remove-audio-from-video",
    title: "Remove Audio from Video Free Offline - Instant Mute Video",
    h1: "Remove Audio Track from Video (Zero Quality Loss)",
    subtitle:
      "Strip microphone noise or background music cleanly without re-encoding video frames whenever container allows.",
    metaDescription:
      "Remove audio from MP4, MOV, WebM, or MKV videos instantly in your browser. Discards audio track while preserving original video quality.",
    keywords: [
      "remove audio from video",
      "mute video online free",
      "strip audio track from mp4",
    ],
    badge: "Instant Mute",
    category: "trim-crop",
    initialTab: "trim",
    defaultMuteAudio: true,
    defaultCopyMode: true,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Discards the audio track at packet level via Mediabunny — virtually instant on compatible MP4/WebM files!",
    howToSteps: [
      { name: "Select video", text: "Open your clip locally." },
      { name: "Keep Mute Audio toggled ON", text: "Strips audio track cleanly." },
      { name: "Export muted video", text: "Smaller file size with zero video quality loss." },
    ],
    faqs: [
      {
        question: "Does muting reduce file size?",
        answer:
          "Yes — removing stereo AAC/PCM audio saves roughly 1 MB per minute of video cleanly.",
      },
    ],
    relatedSlugs: [
      "trim-video-without-reencoding",
      "extract-audio-from-mp4",
      "compress-video-for-discord",
    ],
    legacyToolHref: "/tools/video-editor",
    legacyToolLabel: "Classic Video Editor Tool",
  },
  {
    slug: "rotate-video-online",
    title: "Rotate & Flip Video 90° / 180° / 270° Free Online",
    h1: "Rotate or Flip Sideways Video Online",
    subtitle:
      "Fix sideways phone videos permanently with clockwise 90°/180°/270° rotation or horizontal mirror flip.",
    metaDescription:
      "Rotate sideways or upside-down MP4, MOV, and WebM videos 90, 180, or 270 degrees offline in your browser.",
    keywords: [
      "rotate video online",
      "flip video horizontally online",
      "fix sideways iphone video",
    ],
    badge: "Rotate / Mirror",
    category: "trim-crop",
    initialTab: "trim",
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Applies true pixel rotation/flip cleanly so every video player renders upright.",
    howToSteps: [
      { name: "Load sideways video", text: "Drop MOV/MP4." },
      { name: "Pick 90° / 180° / 270° / Flip", text: "Preview orientation before export." },
      { name: "Export corrected MP4", text: "Fixed orientation baked safely." },
    ],
    faqs: [
      {
        question: "Does this also mirror webcam recordings?",
        answer: "Yes — enable Horizontal Flip to mirror backwards text in webcam footage.",
      },
    ],
    relatedSlugs: [
      "trim-video-without-reencoding",
      "compress-iphone-mov-video",
      "cut-video-for-youtube-shorts",
    ],
    legacyToolHref: "/tools/video-editor",
    legacyToolLabel: "Classic Video Editor Tool",
  },
  {
    slug: "mov-to-mp4-online",
    title: "MOV to MP4 Converter Free Offline - Hardware WebCodecs Speed",
    h1: "Convert QuickTime MOV to Universal MP4",
    subtitle:
      "Turn Apple QuickTime `.mov` files (H.264 or iPhone 10-bit HEVC) into universally playable `.mp4` right on your device.",
    metaDescription:
      "Convert MOV to MP4 free in your browser without file size limits. Remuxes H.264/AAC at top speed or transcodes iPhone HEVC locally.",
    keywords: [
      "mov to mp4 converter",
      "convert quicktime mov to mp4 online",
      "mov to mp4 no upload",
    ],
    badge: "MOV -> MP4",
    category: "convert",
    initialTab: "compress",
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Detects compatible H.264/AAC `.mov` sources vs Apple HEVC (H.265) / ProRes recordings; transcoding iPhone MOV to H.264 MP4 eliminates Windows Media Player codec prompts and editor scrubbing stutter.",
    specs: [
      { label: "Fast Path (H.264 + AAC MOV)", value: "Packet container remux or Fast-Start MP4 output" },
      { label: "iPhone HEVC / 10-bit MOV", value: "Hardware WebCodecs transcode to universal H.264 MP4" },
      { label: "Display Matrix Rotation", value: "Respects vertical/portrait phone orientation cleanly" },
    ],
    howToSteps: [
      { name: "Drop MOV file", text: "Direct local access — zero cloud transfer." },
      { name: "Keep MP4 output", text: "Choose Quality mode to preserve crisp bitrate or target exact MB for sharing." },
      { name: "Download MP4", text: "Compatible with Windows, Android, Slack, GitHub PRs, and web browsers." },
    ],
    faqs: [
      {
        question: "Is MOV to MP4 conversion instant for H.264 MOVs?",
        answer:
          "Yes! Mediabunny can stream-copy compatible H.264 video packets cleanly inside the Trim/Copy tab, or transcode iPhone HEVC to universal H.264 here.",
      },
    ],
    relatedSlugs: [
      "compress-iphone-mov-video",
      "webm-to-mp4-converter",
      "mkv-to-mp4-online",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Video Compressor Tool",
  },
  {
    slug: "webm-to-mp4-converter",
    title: "WebM to MP4 Converter Online Free - Fix Unseekable Recordings",
    h1: "Convert WebM to MP4 in Browser",
    subtitle:
      "Fix Chrome/Loom MediaRecorder WebM files missing duration seek bars and convert VP8/VP9/AV1 clips into crisp H.264 MP4 for GitHub PRs, QuickTime & Premiere.",
    metaDescription:
      "Convert WebM screen recordings to seekable H.264 MP4 offline free. Fixes broken WebM timelines & unlocks GitHub PR, Premiere Pro, and iOS playback.",
    keywords: [
      "webm to mp4 converter",
      "convert screen recording webm to mp4",
      "vp9 webm to h264 mp4",
    ],
    badge: "WebM -> MP4",
    category: "convert",
    initialTab: "compress",
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Fixes two real-world browser recording headaches at once: missing Matroska duration `Cues` (broken scrubbing bar) and portals like GitHub PRs, QuickTime, and iOS rejecting `.webm` uploads.",
    specs: [
      { label: "Input Codecs Supported", value: "VP8, VP9, AV1 + Opus/Vorbis inside `.webm`" },
      { label: "Output Container", value: "Fast-Start MP4 (`moov` metadata written upfront)" },
      { label: "Platform Compatibility Fixed", value: "GitHub Issues/PRs, QuickTime, Safari/iOS, Premiere Pro" },
    ],
    howToSteps: [
      { name: "Open WebM recording", text: "Even browser MediaRecorder recordings missing duration headers work cleanly." },
      { name: "Select MP4 output", text: "Writes a complete Fast-Start seek index with H.264 video + AAC audio." },
      { name: "Download MP4", text: "Ready for GitHub PR comments, Final Cut, Premiere, WhatsApp, and iOS." },
    ],
    faqs: [
      {
        question: "Why won't my WebM screen recording seek properly or upload to GitHub?",
        answer:
          "Browser MediaRecorder WebM streams often omit seek cue tables (`Cues`), and GitHub PRs only accept `.mp4`/`.mov` files. Converting to Fast-Start MP4 rebuilds full timeline seeking and universal compatibility.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-github",
      "mp4-to-webm-converter",
      "mkv-to-mp4-online",
      "compress-video-for-slack",
    ],
    legacyToolHref: "/tools/screen-recorder",
    legacyToolLabel: "Screen Recorder Tool",
  },
  {
    slug: "mp4-to-webm-converter",
    title: "MP4 to WebM Converter Free - Modern VP9/AV1 Web Video",
    h1: "Convert MP4 to Compact WebM (VP9 / Opus)",
    subtitle:
      "Produce open, royalty-free WebM videos with VP9/VP8 video and Opus audio for websites and documentation.",
    metaDescription:
      "Convert MP4 videos to lightweight VP9/Opus WebM offline using WebCodecs. Ideal for docs, markdown, and high-speed websites.",
    keywords: [
      "mp4 to webm converter",
      "vp9 webm encoder browser",
      "convert mp4 to webm free",
    ],
    badge: "MP4 -> WebM",
    category: "convert",
    initialTab: "compress",
    defaultVideoFormat: "webm",
    benchmarkNote:
      "Uses browser VP9 + Opus encoders for crisp small-footprint `<video>` embeds.",
    specs: [
      { label: "Output Codecs", value: "VP9 (hardware/software WebCodecs) + Opus audio" },
      { label: "Ideal Use Cases", value: "Docs `<video>` embeds, lightweight marketing loops" },
      { label: "Fallback Note", value: "Avoid `.webm` if targeting GitHub PR comments (use MP4)" },
    ],
    howToSteps: [
      { name: "Drop MP4", text: "Runs 100% locally." },
      { name: "Output format: WebM", text: "Pre-selected for open web embeds." },
      { name: "Download WebM", text: "Smaller web embeds with Opus audio." },
    ],
    faqs: [
      {
        question: "Why choose WebM over MP4 for web embeds?",
        answer:
          "VP9 + Opus WebM achieves strong compression efficiency at low bitrates without patent licensing restrictions.",
      },
    ],
    relatedSlugs: [
      "webm-to-mp4-converter",
      "video-to-gif-converter",
      "reduce-mp4-file-size",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Video Compressor Tool",
  },
  {
    slug: "mkv-to-mp4-online",
    title: "MKV to MP4 Converter Free Offline (OBS & Premiere Pro Fix)",
    h1: "Convert MKV (OBS Recordings) to MP4",
    subtitle:
      "Turn crash-safe OBS Studio Matroska `.mkv` recordings into Adobe Premiere Pro, DaVinci, GitHub, and mobile-ready `.mp4` locally without uploading gigabytes.",
    metaDescription:
      "Convert huge OBS MKV files to MP4 offline in your browser with zero server upload. Fixes Adobe Premiere & GitHub MKV rejection fast.",
    keywords: [
      "mkv to mp4 converter online",
      "convert obs mkv to mp4 offline",
      "mkv to mp4 premiere pro",
      "mkv to mp4 no upload",
    ],
    badge: "OBS MKV -> MP4",
    category: "convert",
    initialTab: "compress",
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Creators record OBS in `.mkv` so crashes never corrupt files, then hit Premiere Pro, Safari, and GitHub rejecting `.mkv`. Mediabunny reads local byte ranges lazily via `BlobSource` without uploading multi-gigabyte captures.",
    specs: [
      { label: "Why OBS Records .MKV", value: "Resilient against power loss/crashes unlike unfinalized `.mp4`" },
      { label: "Editors Fixed", value: "Adobe Premiere Pro, Final Cut, QuickTime, GitHub PRs" },
      { label: "Large-File Memory Profile", value: "Lazy byte-range demux via BlobSource (never uploads)" },
      { label: "Quality Preservation", value: "Stream-copy compatible H.264/AAC or compress to target MB" },
    ],
    howToSteps: [
      { name: "Open OBS MKV file", text: "Zero upload even on multi-hundred-MB recordings." },
      { name: "Pick Quality or Target MB", text: "Keep studio quality for editing or target 9.5 MB / 19 MB for GitHub / Discord." },
      { name: "Save Fast-Start MP4", text: "Drops straight into Adobe Premiere Pro, DaVinci Resolve, or mobile chat." },
    ],
    faqs: [
      {
        question: "Why does Adobe Premiere Pro refuse to import my OBS MKV file?",
        answer:
          "Premiere Pro dropped native Matroska (.mkv) import support. Converting to standard MP4 here lets you keep recording safely in OBS .mkv without uploading gigabytes to third-party servers.",
      },
      {
        question: "Does Mediabunny read large MKVs into RAM all at once?",
        answer:
          "No, BlobSource slices only the needed byte ranges from disk during demuxing.",
      },
    ],
    relatedSlugs: [
      "mov-to-mp4-online",
      "webm-to-mp4-converter",
      "compress-video-for-github",
      "extract-audio-from-mp4",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Video Compressor Tool",
  },
  {
    slug: "video-to-gif-converter",
    title: "Video to Animated GIF Converter Free - Custom FPS & Width",
    h1: "Convert Video Clips to Smooth Animated GIF",
    subtitle:
      "Trim the exact funny moment or UI bug walkthrough, choose 10–15 FPS and crisp width, and generate a looping GIF locally.",
    metaDescription:
      "Create crisp animated GIFs from MP4, MOV, or WebM clips offline in your browser. Set start/end trim, FPS, and width with zero watermarks.",
    keywords: [
      "video to gif converter",
      "mp4 to gif online free",
      "screen recording to gif no watermark",
    ],
    badge: "GIF Generator",
    category: "convert",
    initialTab: "gif-frames",
    benchmarkNote:
      "Renders decoded video frames cleanly to an adaptive quantized GIF89a loop with customizable FPS.",
    howToSteps: [
      { name: "Load video", text: "Pick the clip to animate." },
      { name: "Set trim range & FPS", text: "2–10 second clips at 10–12 FPS keep GIF size small and sharp." },
      { name: "Generate & Download GIF", text: "Loops infinitely for docs, Slack, and PR comments." },
    ],
    faqs: [
      {
        question: "What FPS should I pick for Slack / GitHub README GIFs?",
        answer:
          "10 to 12 FPS at 480px or 640px width looks smooth for UI walkthroughs while keeping the GIF under a few megabytes.",
      },
    ],
    relatedSlugs: [
      "extract-frames-from-video",
      "compress-video-under-10mb",
      "trim-video-without-reencoding",
    ],
    legacyToolHref: "/tools/gif-maker",
    legacyToolLabel: "Classic GIF Maker Tool",
  },
  {
    slug: "extract-frames-from-video",
    title: "Extract High-Res Frames from Video Online Free (PNG / JPEG Stills)",
    h1: "Extract Crisp PNG/JPEG Still Frames from Video",
    subtitle:
      "Grab thumbnails, storyboard frames, or lossless PNG screenshots cleanly at exact timestamps without screen-shot compression.",
    metaDescription:
      "Extract full-resolution PNG or JPEG frames from MP4, MOV, or WebM videos inside your browser. Zero upload, exact frame timestamps.",
    keywords: [
      "extract frames from video",
      "video to png frames online",
      "grab high quality thumbnail from video",
    ],
    badge: "Frame Capture",
    category: "convert",
    initialTab: "gif-frames",
    benchmarkNote:
      "Uses Mediabunny CanvasSink.canvasesAtTimestamps for frame-accurate lossless RGBA extraction.",
    howToSteps: [
      { name: "Open video", text: "Works with 4K MOV, MP4, WebM, and MKV." },
      { name: "Extract Burst or Current Frame", text: "Grab 6–12 evenly spaced stills or the exact playhead frame." },
      { name: "Download full-res PNGs", text: "Use straight as YouTube thumbnails or docs assets." },
    ],
    faqs: [
      {
        question: "Does this extract full native video resolution?",
        answer:
          "Yes! Still captures match the decoded video dimensions up to 4K without browser screenshot scaling blur.",
      },
    ],
    relatedSlugs: [
      "video-to-gif-converter",
      "trim-video-without-reencoding",
      "cut-video-for-youtube-shorts",
    ],
    legacyToolHref: "/tools/video-editor",
    legacyToolLabel: "Video Editor Tool",
  },
  {
    slug: "extract-audio-from-mp4",
    title: "Extract Audio from MP4 Video Free - MP3, WAV, M4A, Opus",
    h1: "Extract Audio from MP4, MOV & WebM Offline",
    subtitle:
      "Pull podcasts, voiceovers, music stems, or lecture audio cleanly in MP3, lossless 16-bit WAV, M4A/AAC, or Opus — in seconds.",
    metaDescription:
      "Extract high-quality MP3, WAV, M4A, or Opus audio from any video file without uploading to a server. Fast offline browser processing.",
    keywords: [
      "extract audio from mp4",
      "video to audio extractor offline",
      "rip audio from mov mp4 free",
    ],
    badge: "Audio Extractor",
    category: "audio-ai",
    initialTab: "audio-ai",
    defaultAudioFormat: "mp3",
    benchmarkNote:
      "Demuxes and decodes audio directly in memory without playing video in real time!",
    howToSteps: [
      { name: "Load video or audio", text: "Supports MP4, MOV, MKV, WebM, WAV, M4A." },
      { name: "Choose MP3, WAV, M4A, or Opus", text: "Optional trim window extracts just the song or quote." },
      { name: "Extract or Transcribe with AI", text: "Download audio or run Whisper AI right in the same panel." },
    ],
    faqs: [
      {
        question: "How fast is extraction compared to real-time recorders?",
        answer:
          "Mediabunny reads compressed audio packets directly — extracting 10 minutes of audio usually finishes in a few seconds.",
      },
    ],
    relatedSlugs: [
      "video-to-mp3-offline",
      "video-to-wav-extractor",
      "transcribe-video-to-srt-offline",
    ],
    legacyToolHref: "/tools/video-to-audio-converter",
    legacyToolLabel: "Classic Video to Audio Converter",
  },
  {
    slug: "video-to-mp3-offline",
    title: "Video to MP3 Converter Offline Free - No Upload Required",
    h1: "Convert Video to MP3 Completely Offline",
    subtitle:
      "Extract clean 192 kbps MP3 audio from MP4, MKV, MOV, or WebM videos inside your browser tab.",
    metaDescription:
      "Convert MP4, MOV, or WebM videos to MP3 audio offline in your browser. Fast, private, zero cloud uploads or wait queues.",
    keywords: [
      "video to mp3 offline",
      "mp4 to mp3 converter browser",
      "convert mov to mp3 no upload",
    ],
    badge: "MP3 Export",
    category: "audio-ai",
    initialTab: "audio-ai",
    defaultAudioFormat: "mp3",
    benchmarkNote:
      "Combines Mediabunny demuxing with browser/lamejs MP3 encoding so Chrome, Safari, and Firefox all export standard `.mp3` files.",
    howToSteps: [
      { name: "Drop video file", text: "Private local access." },
      { name: "Select MP3 format", text: "Optionally set Start/End seconds." },
      { name: "Download MP3", text: "Universal playback on every device." },
    ],
    faqs: [
      {
        question: "Does this upload my lectures or voice memos?",
        answer: "Never. Everything executes locally in JavaScript/WebCodecs.",
      },
    ],
    relatedSlugs: [
      "extract-audio-from-mp4",
      "video-to-wav-extractor",
      "audio-to-text-whisper-browser",
    ],
    legacyToolHref: "/tools/video-to-audio-converter",
    legacyToolLabel: "Video to Audio Converter",
  },
  {
    slug: "video-to-wav-extractor",
    title: "Convert Video to Lossless 16-bit WAV Online Free (Offline)",
    h1: "Extract Lossless PCM WAV Audio from Video",
    subtitle:
      "Prepare studio-clean 16-bit PCM `.wav` stems from screen captures or interviews for Pro Tools, Audition, or Logic Pro.",
    metaDescription:
      "Convert MP4, MOV, or WebM videos to uncompressed 16-bit WAV audio offline in your browser.",
    keywords: [
      "video to wav converter",
      "extract wav from mp4 offline",
      "mov to pcm wav free",
    ],
    badge: "16-bit WAV",
    category: "audio-ai",
    initialTab: "audio-ai",
    defaultAudioFormat: "wav",
    benchmarkNote:
      "Direct 16-bit PCM RIFF WAV generation via Mediabunny WavOutputFormat.",
    howToSteps: [
      { name: "Load video", text: "Any supported container with an audio track." },
      { name: "Keep WAV selected", text: "No lossy generation loss." },
      { name: "Download WAV", text: "Import straight into any DAW." },
    ],
    faqs: [
      {
        question: "Why extract WAV instead of MP3 for editing?",
        answer:
          "WAV is uncompressed PCM — re-editing and normalizing WAV files avoids double-compression artifacts.",
      },
    ],
    relatedSlugs: [
      "extract-audio-from-mp4",
      "video-to-mp3-offline",
      "transcribe-video-to-srt-offline",
    ],
    legacyToolHref: "/tools/video-to-audio-converter",
    legacyToolLabel: "Video to Audio Converter",
  },
  {
    slug: "transcribe-video-to-srt-offline",
    title: "Transcribe Video to SRT Captions Offline with In-Browser AI Whisper",
    h1: "Transcribe Video to .SRT / .VTT Subtitles Offline (AI Whisper)",
    subtitle:
      "Run real OpenAI Whisper models locally in your browser via WebGPU / WASM. Zero audio leaves your computer — perfect for private meetings, podcasts & interviews.",
    metaDescription:
      "Free private AI video transcription inside your browser using Whisper WebGPU/WASM. Generate timestamped .SRT, .VTT captions and plain text offline.",
    keywords: [
      "transcribe video to srt offline",
      "whisper in browser free",
      "private ai subtitle generator",
      "mp4 to srt captions no upload",
    ],
    badge: "Local AI Whisper",
    category: "audio-ai",
    initialTab: "audio-ai",
    benchmarkNote:
      "Runs OpenAI Whisper inside a background Web Worker using WebGPU when available (automatic WASM fallback) and caches model weights in your browser.",
    howToSteps: [
      { name: "Drop video or audio file", text: "MP4, MOV, WebM, MP3, WAV, or M4A." },
      { name: "Click Transcribe with Whisper AI", text: "Extracts 16kHz mono PCM locally and runs Whisper inside a Web Worker." },
      { name: "Download .SRT / .VTT / .TXT", text: "Click any timestamped line to seek the video directly to that moment." },
    ],
    faqs: [
      {
        question: "Do I need an API key or account?",
        answer:
          "No API key or login needed. The quantized Whisper ONNX weights (~40–150 MB depending on model size) download once directly from Hugging Face Hub and cache locally in your browser.",
      },
      {
        question: "Are my confidential interview or meeting recordings sent to OpenAI or any cloud?",
        answer:
          "Never. Inference runs inside your device's GPU (WebGPU) or CPU (WASM Web Worker).",
      },
    ],
    relatedSlugs: [
      "audio-to-text-whisper-browser",
      "extract-audio-from-mp4",
      "cut-video-for-youtube-shorts",
    ],
    legacyToolHref: "/tools/speech-to-text",
    legacyToolLabel: "Live Mic Speech-to-Text Tool",
  },
  {
    slug: "audio-to-text-whisper-browser",
    title: "Audio to Text Offline Transcriber - Private AI Whisper in Browser",
    h1: "Private Audio-to-Text AI Transcriber (Local Whisper)",
    subtitle:
      "Transcribe voice memos, podcasts, interviews, and lectures locally with WebGPU/WASM Whisper — clickable timestamps & SRT/VTT/TXT export.",
    metaDescription:
      "Transcribe MP3, WAV, M4A, or WebM audio recordings to accurate text and subtitles locally with AI Whisper in your browser.",
    keywords: [
      "audio to text offline whisper",
      "transcribe mp3 free private",
      "whisper webgpu online",
    ],
    badge: "WebGPU / WASM AI",
    category: "audio-ai",
    initialTab: "audio-ai",
    benchmarkNote:
      "Supports English-fast Whisper Tiny/Base plus multilingual Whisper for interviews in dozens of languages.",
    howToSteps: [
      { name: "Load audio or video", text: "MP3, WAV, OGG, M4A, MP4, WebM." },
      { name: "Pick Whisper Tiny or Base", text: "WebGPU accelerates inference automatically on supported GPUs." },
      { name: "Copy text or export captions", text: "One-click copy or download `.srt`, `.vtt`, `.txt`." },
    ],
    faqs: [
      {
        question: "How long does first-time loading take?",
        answer:
          "The first run downloads the quantized ONNX model (approx. 40 MB for whisper-tiny.en). Subsequent transcriptions start in ~1 second from browser cache.",
      },
    ],
    relatedSlugs: [
      "transcribe-video-to-srt-offline",
      "extract-audio-from-mp4",
      "video-to-mp3-offline",
    ],
    legacyToolHref: "/tools/speech-to-text",
    legacyToolLabel: "Live Mic Speech-to-Text Tool",
  },
  {
    slug: "send-large-video-privately",
    title: "Send Large Video Files Privately - End-to-End Encrypted Transfer",
    h1: "Send Large Video Files with Zero-Knowledge Encryption",
    subtitle:
      "Compress first if needed — or stream multi-gigabyte raw footage directly peer-to-peer or as a WebCrypto AES-GCM encrypted package.",
    metaDescription:
      "Send large MP4 and MOV videos privately without unencrypted cloud storage. Direct P2P WebRTC streaming or client-side AES-256-GCM encryption.",
    keywords: [
      "send large video privately",
      "encrypted video file transfer",
      "p2p share large video free",
    ],
    badge: "AES-GCM + P2P",
    category: "share",
    initialTab: "compress",
    targetSizeMb: 24,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Combines client-side AES-GCM encryption (key kept strictly in URL `#fragment`) and direct WebRTC P2P file streaming via DropStream.",
    howToSteps: [
      { name: "Load or shrink your video", text: "Optionally shrink size or keep full raw file quality." },
      { name: "Click Encrypted / P2P Share", text: "Encrypts in browser with WebCrypto AES-256-GCM or launches a live P2P room." },
      { name: "Send link or encrypted `.wte` package", text: "Recipient decrypts locally in browser on `/s` or receives live on `/drop`." },
    ],
    faqs: [
      {
        question: "Can servers ever decrypt files encrypted here?",
        answer:
          "No. The AES-256-GCM key is generated inside your browser's `crypto.subtle` engine and resides in the URL `#fragment`, which browsers never transmit in HTTP requests.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-gmail",
      "compress-video-for-discord",
      "mkv-to-mp4-online",
    ],
    legacyToolHref: "/drop",
    legacyToolLabel: "Open DropStream P2P Transfer",
  },
];

export const MEDIA_SEO_PRESETS_MAP = new Map<string, MediaSeoPreset>(
  MEDIA_SEO_PRESETS.map((preset) => [preset.slug, preset]),
);

export function getMediaPresetBySlug(slug: string): MediaSeoPreset | undefined {
  return MEDIA_SEO_PRESETS_MAP.get(slug);
}

/**
 * Returns factual, deterministic technical specifications tailored to each
 * workflow preset for structured page rendering and screen-reader clarity.
 */
export function getPresetSpecs(preset: MediaSeoPreset): MediaPresetSpec[] {
  if (preset.specs && preset.specs.length > 0) {
    return preset.specs;
  }

  const engineLabel =
    preset.category === "audio-ai"
      ? preset.initialTab === "audio-ai" && !preset.defaultAudioFormat
        ? "OpenAI Whisper ONNX in Web Worker (WebGPU with automatic WASM fallback)"
        : "Browser WebCodecs / AudioBuffer + pure WASM encoders (100% offline)"
      : preset.category === "share"
        ? "WebCrypto AES-256-GCM (#fragment key) + WebRTC DropStream (OPFS)"
        : "Mediabunny WebCodecs hardware encode / zero-loss packet stream-copy";

  const formatLabel = preset.defaultAudioFormat
    ? preset.defaultAudioFormat.toUpperCase()
    : preset.initialTab === "gif-frames"
      ? preset.slug.includes("gif")
        ? "GIF89a (LZW Palette)"
        : "PNG / WebP Stills"
      : preset.initialTab === "audio-ai" && !preset.defaultAudioFormat
        ? ".SRT, .VTT, .TXT + Timestamped Transcript"
        : `${(preset.defaultVideoFormat ?? "mp4").toUpperCase()} (${preset.defaultCopyMode ? "Stream-Copy capable" : "H.264 / Fast-Start"})`;

  const rows: MediaPresetSpec[] = [
    { label: "Execution Engine", value: engineLabel },
    { label: "Output Format", value: formatLabel },
  ];

  if (typeof preset.targetSizeMb === "number") {
    rows.push({
      label: "Default Target Ceiling",
      value: `${preset.targetSizeMb} MB (6% mux headroom reserved automatically)`,
    });
  }

  if (preset.defaultAspectRatio && preset.defaultAspectRatio !== "original") {
    rows.push({
      label: "Pre-Selected Aspect Crop",
      value: `${preset.defaultAspectRatio} centered safe-frame (even dimensions enforced)`,
    });
  }

  rows.push({
    label: "Audio Handling",
    value: preset.defaultMuteAudio
      ? "Audio muted by default (allocates 100% bitrate to crisp video)"
      : "Preserves crisp stereo audio (one-click Mute toggle supported)",
  });

  rows.push({
    label: "Upload / Server Exposure",
    value: "Zero server uploads — media stays strictly inside local RAM/disk",
  });

  return rows;
}
