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
    id: "discord",
    label: "Discord Free (9.5 MB)",
    shortLabel: "Discord 9.5 MB",
    targetMb: 9.5,
    limitNote: "Safe under Discord's 10 MB free upload ceiling",
    badge: "10 MB Cap",
  },
  {
    id: "whatsapp",
    label: "WhatsApp Video (15.5 MB)",
    shortLabel: "WhatsApp 15.5 MB",
    targetMb: 15.5,
    limitNote: "Fast mobile delivery without re-compression",
    badge: "16 MB Cap",
  },
  {
    id: "gmail",
    label: "Gmail / Email (24 MB)",
    shortLabel: "Gmail 24 MB",
    targetMb: 24,
    limitNote: "Fits cleanly under Gmail's 25 MB attachment limit",
    badge: "25 MB Cap",
  },
  {
    id: "slack",
    label: "Slack / Teams (48 MB)",
    shortLabel: "Slack 48 MB",
    targetMb: 48,
    limitNote: "Crisp 1080p clip under standard workspace limits",
    badge: "50 MB Cap",
  },
];

export type MediaSeoCategory =
  | "compress"
  | "trim-crop"
  | "convert"
  | "audio-ai"
  | "share";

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
  howToSteps: Array<{ name: string; text: string }>;
  faqs: Array<{ question: string; answer: string }>;
  relatedSlugs: string[];
  legacyToolHref: string;
  legacyToolLabel: string;
}

export const MEDIA_SEO_PRESETS: MediaSeoPreset[] = [
  {
    slug: "compress-video-for-discord",
    title: "Compress Video for Discord Under 10 MB Free (No Upload)",
    h1: "Compress Video for Discord Under 10 MB",
    subtitle:
      "Target 9.5 MB automatically with hardware WebCodecs acceleration. Zero cloud uploads, zero watermarks.",
    metaDescription:
      "Shrink any MP4, MOV, or WebM video under Discord's 10 MB free upload limit right in your browser. Zero upload, WebCodecs hardware speed, audio preserved.",
    keywords: [
      "compress video for discord",
      "discord video compressor 10mb",
      "shrink video under 10mb",
      "discord file too powerful compressor",
    ],
    badge: "9.5 MB Preset",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "discord",
    targetSizeMb: 9.5,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Automatically reserves 6% container headroom and dials down video resolution only when bitrate drops below 950 kbps so your gaming clip stays sharp under 10 MB.",
    howToSteps: [
      {
        name: "Drop your gaming or screen recording",
        text: "Select any MP4, MOV, MKV, or WebM clip. Nothing is uploaded — decoding happens locally on your device.",
      },
      {
        name: "Keep the 9.5 MB Discord preset",
        text: "The engine computes exact video bitrate from your clip length minus audio budget so output lands safely below 10 MB.",
      },
      {
        name: "Export or grab an encrypted share link",
        text: "Preview Before vs After quality side-by-side and save your MP4 or stream it straight via DropStream P2P.",
      },
    ],
    faqs: [
      {
        question: "Why compress to 9.5 MB instead of 10.0 MB for Discord?",
        answer:
          "MP4 container headers and rate-control peaks can fluctuate by a few hundred kilobytes. Targeting 9.5 MB guarantees Discord accepts the upload cleanly without rejecting for 10 MB overflow.",
      },
      {
        question: "Does this upload my gameplay clip to any server?",
        answer:
          "No. Mediabunny and WebCodecs encode every frame locally on your GPU/CPU inside the browser tab.",
      },
    ],
    relatedSlugs: [
      "compress-video-under-10mb",
      "trim-video-without-reencoding",
      "compress-video-for-whatsapp",
      "video-to-gif-converter",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-whatsapp",
    title: "Compress Video for WhatsApp Free - Target Under 16 MB Online",
    h1: "Compress Video for WhatsApp Under 16 MB",
    subtitle:
      "Optimize H.264/AAC MP4 clips to 15.5 MB so WhatsApp delivers smooth video without blurry server re-encoding.",
    metaDescription:
      "Compress MP4 or iPhone MOV videos for WhatsApp under 16 MB in your browser. Zero upload privacy, fast WebCodecs export, mobile ready.",
    keywords: [
      "compress video for whatsapp",
      "whatsapp video compressor 16mb",
      "reduce iphone video size for whatsapp",
      "shrink video for whatsapp status",
    ],
    badge: "15.5 MB Preset",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "whatsapp",
    targetSizeMb: 15.5,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Outputs H.264 + AAC in fast-start MP4 so WhatsApp mobile apps preview immediately without green frames or playback errors.",
    howToSteps: [
      {
        name: "Choose your video file",
        text: "Open any iPhone MOV, Android MP4, or screen capture directly from your phone or desktop.",
      },
      {
        name: "Apply WhatsApp 15.5 MB target",
        text: "Optionally trim extra seconds or keep full length while keeping output below 16 MB.",
      },
      {
        name: "Download compressed MP4",
        text: "Verify file size in bytes and send directly in WhatsApp chat or Status.",
      },
    ],
    faqs: [
      {
        question: "Does it work with iPhone HEVC MOV videos?",
        answer:
          "Yes, when your browser supports HEVC WebCodecs decoding (Safari, Chrome with hardware decoder, Edge), it converts directly to crisp standard MP4.",
      },
      {
        question: "Is my personal video private?",
        answer:
          "Yes — zero cloud storage or remote transcoding servers touch your personal clips.",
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
    title: "Compress Video for Gmail Attachment (Under 25 MB Free)",
    h1: "Compress Video for Gmail Under 25 MB",
    subtitle:
      "Fit client demos, lectures, or bug repros neatly into a 24 MB MP4 attachment — or generate a zero-knowledge encrypted link.",
    metaDescription:
      "Compress large videos to fit Gmail's 25 MB attachment limit offline in your browser. Hardware WebCodecs speed, zero file uploads, private.",
    keywords: [
      "compress video for gmail",
      "compress video for email 25mb",
      "make video small enough to email",
      "shrink mp4 for gmail attachment",
    ],
    badge: "24 MB Preset",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "gmail",
    targetSizeMb: 24,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Balances crisp 720p/1080p text readability for screen recordings while keeping byte size safely under Gmail's 25 MB MIME attachment threshold.",
    howToSteps: [
      {
        name: "Load the video you want to email",
        text: "Drop an oversized screen recording or camera clip into the studio.",
      },
      {
        name: "Lock target size to 24 MB",
        text: "If the recording is over 3 minutes, optionally mute background mic audio to allocate more bitrate to video.",
      },
      {
        name: "Attach to Gmail or share P2P",
        text: "Save the under-25 MB MP4 or send the original uncompressed file peer-to-peer via DropStream.",
      },
    ],
    faqs: [
      {
        question: "Why 24 MB for Gmail?",
        answer:
          "Email base64 MIME encoding adds overhead when attaching files, and some mail relays reject attachments right at 25 MB. 24 MB gives reliable delivery.",
      },
      {
        question: "What if my video is 1 GB and cannot compress to 25 MB cleanly?",
        answer:
          "Use our built-in zero-knowledge Encrypted Share / DropStream P2P link right from the studio without losing quality.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-email",
      "compress-video-under-25mb",
      "send-large-video-privately",
      "compress-video-for-slack",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-slack",
    title: "Compress Video for Slack Under 50 MB Free - Browser Studio",
    h1: "Compress Video for Slack & Teams Under 50 MB",
    subtitle:
      "Shrink long product walkthroughs and QA recordings to 48 MB fast without leaking internal company footage to 3rd-party clouds.",
    metaDescription:
      "Compress confidential engineering demos and QA videos under 50 MB for Slack privately in-browser. WebCodecs speed, zero upload.",
    keywords: [
      "compress video for slack",
      "reduce screen recording size for slack",
      "compress video under 50mb",
      "private video compressor offline",
    ],
    badge: "48 MB Preset",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "slack",
    targetSizeMb: 48,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Preserves sharp UI fonts and cursor movement at 1080p for product demos while eliminating bloated lossless OBS/QuickTime file sizes.",
    howToSteps: [
      {
        name: "Drop internal demo or bug capture",
        text: "Works offline inside your browser — NDA recordings never leave your machine.",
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
          "100% safe. Zero bytes of your recording are uploaded to any external backend or cloud bucket during compression.",
      },
      {
        question: "Does it strip unneeded microphone noise?",
        answer:
          "You can toggle Mute Audio with one click if the recording is purely visual UI feedback.",
      },
    ],
    relatedSlugs: [
      "compress-video-under-50mb",
      "compress-video-for-gmail",
      "trim-video-without-reencoding",
      "extract-audio-from-mp4",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-for-email",
    title: "Compress Video for Email Attachment Free (No Server Upload)",
    h1: "Compress Video for Email Under 25 MB",
    subtitle:
      "Shrink videos cleanly for Outlook, Gmail, Yahoo Mail, and Apple Mail without quality muddiness or waiting on uploads.",
    metaDescription:
      "Shrink any video to fit Gmail and Outlook email attachment limits right inside your browser. Fast hardware encoding, zero cloud upload.",
    keywords: [
      "compress video for email",
      "email video size reducer",
      "shrink video for outlook attachment",
      "compress mp4 for email free",
    ],
    badge: "Email 24 MB",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "gmail",
    targetSizeMb: 24,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Calculates audio + video budget automatically so Outlook and Gmail accept the attachment cleanly.",
    howToSteps: [
      {
        name: "Open video in studio",
        text: "Drop MP4, MOV, WebM, or MKV from your device.",
      },
      {
        name: "Target 24 MB",
        text: "Adjust trim sliders if you only need to send the key highlight clip.",
      },
      {
        name: "Download MP4",
        text: "Attach directly to your email draft.",
      },
    ],
    faqs: [
      {
        question: "What email attachment size does this target?",
        answer:
          "It targets 24 MB by default, compatible with Gmail (25 MB) and standard Outlook/Exchange 25 MB limits, and lets you type any custom MB target down to 5 MB.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-gmail",
      "compress-video-under-25mb",
      "compress-video-under-10mb",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-video-under-10mb",
    title: "Compress Video Under 10 MB Online Free - Exact Target Size",
    h1: "Compress Video Under 10 MB Exact Target",
    subtitle:
      "Hit sub-10 MB file size accurately for Discord, GitHub issues, bug trackers, and strict web portals.",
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
    defaultPlatformId: "discord",
    targetSizeMb: 9.5,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Ideal for GitHub pull requests/issues (10 MB upload cap) and Discord free tier.",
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
        text: "Upload cleanly to GitHub PRs, Discord, or Jira.",
      },
    ],
    faqs: [
      {
        question: "Does this work for GitHub PR video attachments?",
        answer:
          "Yes! GitHub free accounts cap video uploads at 10 MB, making the 9.5 MB preset a perfect fit.",
      },
    ],
    relatedSlugs: [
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
      "Predictable 24 MB MP4 compression running at hardware speed inside Chrome, Safari, Edge, and Firefox.",
    metaDescription:
      "Compress MP4, MOV, or MKV videos under 25 MB privately in your browser. Zero upload latency, no watermarks.",
    keywords: [
      "compress video under 25mb",
      "reduce video to 25mb",
      "compress mp4 under 25mb online",
    ],
    badge: "24 MB Target",
    category: "compress",
    initialTab: "compress",
    defaultPlatformId: "gmail",
    targetSizeMb: 24,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Predictable byte-budget rate control eliminates guesswork and multiple re-exports.",
    howToSteps: [
      { name: "Drop file", text: "Choose any large video." },
      { name: "Compress to 24 MB", text: "Automatic bitrate planner runs locally." },
      { name: "Save MP4", text: "Preview before/after quality and download." },
    ],
    faqs: [
      {
        question: "Are there daily limits or watermarks?",
        answer: "None at all. Compress unlimited files with zero branding.",
      },
    ],
    relatedSlugs: [
      "compress-video-for-gmail",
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
      "Keep crisp 1080p detail for multi-minute recordings while staying under 50 MB limits.",
    metaDescription:
      "Shrink videos under 50 MB for Slack, Canvas LMS, and cloud forms offline in your browser.",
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
    benchmarkNote: "Tailored for course submissions, LMS portals, and Slack teams.",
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
      "compress-video-under-25mb",
      "reduce-mp4-file-size",
    ],
    legacyToolHref: "/tools/video-compressor",
    legacyToolLabel: "Classic Video Compressor Tool",
  },
  {
    slug: "compress-iphone-mov-video",
    title: "Compress iPhone MOV Video Online Free - Convert HEVC to Compact MP4",
    h1: "Compress iPhone MOV Video to Compact MP4",
    subtitle:
      "Turn huge 4K iPhone camera roll MOV clips into lightweight cross-platform H.264 MP4s privately.",
    metaDescription:
      "Shrink huge iPhone MOV videos and convert to universal MP4 offline in your browser. Zero cloud wait, full privacy.",
    keywords: [
      "compress iphone mov video",
      "reduce iphone video size",
      "mov compressor online free",
      "shrink 4k iphone video",
    ],
    badge: "MOV -> MP4 Shrink",
    category: "compress",
    initialTab: "compress",
    targetSizeMb: 24,
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Automatically respects iPhone portrait rotation metadata and creates widely compatible H.264 MP4s.",
    howToSteps: [
      { name: "Pick iPhone MOV", text: "Load directly from Files or Photos." },
      { name: "Choose size or quality", text: "Shrink to 9.5 MB, 15.5 MB, or 24 MB." },
      { name: "Save MP4", text: "Plays smoothly on Windows, Android, and browsers." },
    ],
    faqs: [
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
      "Convert iPhone and macOS QuickTime `.mov` files into universally playable `.mp4` right on your device.",
    metaDescription:
      "Convert MOV to MP4 free in your browser without file size upload limits. Fast WebCodecs conversion with optional compression.",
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
      "Fast container remux when MOV already uses H.264/AAC, or WebCodecs transcode for HEVC/ProRes sources.",
    howToSteps: [
      { name: "Drop MOV file", text: "Direct local access — zero cloud transfer." },
      { name: "Keep MP4 output", text: "Choose high quality or specific MB target." },
      { name: "Download MP4", text: "Compatible with Windows, Android, Slack, and web." },
    ],
    faqs: [
      {
        question: "Is MOV to MP4 conversion instant for H.264 MOVs?",
        answer:
          "Yes! Mediabunny copies compatible H.264 video packets directly when bitrate/size re-encoding isn't requested.",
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
    title: "WebM to MP4 Converter Online Free - Browser Screen Recording Fix",
    h1: "Convert WebM to MP4 in Browser",
    subtitle:
      "Turn browser screen recordings and VP8/VP9/AV1 WebM files into crisp H.264 MP4s for editing software and iOS.",
    metaDescription:
      "Convert WebM to MP4 offline in your browser free. Ideal for converting Loom/OBS/browser screen recordings to QuickTime & Premiere MP4.",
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
      "Solves the #1 headache of browser MediaRecorder WebM files: missing duration/seek metadata and Safari/Premiere incompatibility.",
    howToSteps: [
      { name: "Open WebM recording", text: "Even recordings with missing duration headers work." },
      { name: "Select MP4 output", text: "Produces seekable Fast-Start MP4 with AAC audio." },
      { name: "Download", text: "Ready for Final Cut, Premiere, WhatsApp, and iOS." },
    ],
    faqs: [
      {
        question: "Why won't my WebM screen recording seek properly in some players?",
        answer:
          "MediaRecorder WebM files often omit duration cue tables. Converting to Fast-Start MP4 writes a complete seek index cleanly.",
      },
    ],
    relatedSlugs: [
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
    title: "MKV to MP4 Converter Free Offline (OBS Recordings Ready)",
    h1: "Convert MKV (OBS Recordings) to MP4",
    subtitle:
      "Turn OBS Studio Matroska `.mkv` recordings into Adobe Premiere / DaVinci / mobile-ready `.mp4` locally without uploading gigabytes.",
    metaDescription:
      "Convert huge OBS MKV video files to MP4 right inside your browser with zero server upload. Remuxes H.264/AAC at top speed.",
    keywords: [
      "mkv to mp4 converter online",
      "convert obs mkv to mp4 offline",
      "mkv to mp4 no upload",
    ],
    badge: "MKV -> MP4",
    category: "convert",
    initialTab: "compress",
    defaultVideoFormat: "mp4",
    benchmarkNote:
      "Avoid uploading gigabyte OBS MKV recordings to slow websites — Mediabunny reads local chunks lazily via BlobSource!",
    howToSteps: [
      { name: "Open OBS MKV file", text: "Zero upload even on multi-hundred-MB recordings." },
      { name: "Select Quality / Copy mode", text: "Remux or compress directly to MP4." },
      { name: "Save MP4", text: "Ready for any NLE editor or mobile share." },
    ],
    faqs: [
      {
        question: "Does Mediabunny read large MKVs into memory all at once?",
        answer:
          "No, BlobSource slices only the needed byte ranges from disk during demuxing.",
      },
    ],
    relatedSlugs: [
      "mov-to-mp4-online",
      "webm-to-mp4-converter",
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
