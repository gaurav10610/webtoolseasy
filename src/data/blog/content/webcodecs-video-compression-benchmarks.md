# How WebCodecs Hits Exact 9.5 MB & 19 MB Video Targets in the Browser (Zero Upload)

Every developer and gamer has hit the same frustrating wall: you record a crisp 45-second bug reproduction or gameplay clip, drag it into a GitHub PR or Discord channel, and get rejected for being 2 MB over the upload limit.

Most online video compressors solve this by uploading your confidential footage to a third-party server, queuing it behind paid users, stamping a watermark on the output, or deleting your project after 72 hours.

In **WebToolsEasy**, the entire pipeline — demuxing, downscaling, bitrate budgeting, H.264/AAC encoding, PII redaction, and Whisper AI captioning — runs **100% locally in your browser** via **WebCodecs + Mediabunny**. Zero bytes leave your machine.

Try it directly:
- [Compress Video for GitHub PRs Under 10 MB (9.5 MB target)](https://webtoolseasy.com/media/compress-video-for-github)
- [Compress Video for Discord Free Under 20 MB (19 MB target)](https://webtoolseasy.com/media/compress-video-for-discord)
- [Generate Offline Whisper AI `.SRT` Subtitles](https://webtoolseasy.com/media/transcribe-video-to-srt-offline)
- [Open the Full Zero-Upload Media Studio](https://webtoolseasy.com/)

---

## Verified Platform Upload Limits (2026)

Stale blog posts online still quote outdated caps. Here are the verified ceilings our target-size planner targets (leaving headroom for MP4 muxing overhead and Base64 MIME expansion):

| Platform | Real Limit | Safe Target Preset | Why the Headroom Matters |
| :--- | :---: | :---: | :--- |
| **GitHub PR / Issue (Free)** | `10 MB` | **`9.5 MB`** | Prevents MP4 container overshoot from failing PR uploads |
| **Discord (Free)** | `20 MB` | **`19 MB`** | Raised from 10 MB back to 20 MB in Aug 2026; Nitro Basic = 50 MB |
| **Gmail / Outlook.com** | `25 MB` | **`18 MB`** | Base64 MIME encoding adds ~33–35% overhead in transit |
| **WhatsApp** | `2 GB` (Document) | **`15.5 MB`** | Fast inline mobile delivery when not using Document mode |
| **Slack (All Plans)** | `1 GB` / file | **`48 MB`** | Free Slack caps 90-day history & storage pool, not 50 MB/file |

---

## The Exact Target-Size Bitrate Formula

To guarantee an output lands cleanly below `targetSizeMb` without running a slow two-pass upload pipeline, our planner (`src/lib/media-studio/bitrate.ts`) reserves **6% container & rate-control headroom**:

```ts
const rawTargetBytes = Math.round(targetSizeMb * 1024 * 1024);
const usableBytes = Math.round(rawTargetBytes * 0.94); // 6% muxing + overshoot margin
const totalBitrateBps = Math.floor((usableBytes * 8) / effectiveDurationSeconds);
```

Then we allocate audio bitrate adaptively before calculating video bitrate:

- `< 320 kbps` total budget → `48 kbps` audio (or mute!)
- `320–650 kbps` → `64 kbps` audio
- `650–1,400 kbps` → `96 kbps` audio
- `>= 1,400 kbps` → `128 kbps` audio

And finally, we auto-scale resolution proportionally (always rounding to **even pixels** required by H.264/AVC):

- Video `< 320 kbps` → cap longest side at **`480px`**
- Video `< 950 kbps` → cap longest side at **`720px`**
- Video `< 2,200 kbps` → cap longest side at **`1080px`**

This prevents the classic blocky compression failure where a 4K clip starved at 600 kbps looks worse than a crisp 720p encode at the exact same file size.

---

## WebCodecs + Mediabunny vs `ffmpeg.wasm` vs Cloud Converters

| Dimension | WebCodecs + Mediabunny | `ffmpeg.wasm` | Typical Cloud Converters |
| :--- | :--- | :--- | :--- |
| **Hardware GPU Acceleration** | **Yes** (native NVENC/QuickSync/VideoToolbox) | No (CPU-only WASM) | Shared remote queues |
| **Upload Wait Time** | **0 seconds** | 0 seconds | Slow upload + re-download |
| **Privacy (Bug Reports / PII)** | **100% local** (0 bytes sent) | 100% local | Files stored on 3rd-party servers |
| **JS / WASM Payload** | Tiny (~KB muxer + browser API) | ~30+ MB WASM download | Lightweight UI, server lock-in |
| **Watermarks / Free Limits** | **None (MIT open source)** | None | Watermarks, 720p caps, 3-day locks |

---

## Real Browser Compatibility Matrix (2026)

Hardware WebCodecs works across almost all desktop and Android Chrome sessions, with two real caveats every developer should detect upfront:

| Browser / Platform | Video (`VideoEncoder`/`Decoder`) | Audio (`AudioEncoder`/`Decoder`) | Recommendation |
| :--- | :---: | :---: | :--- |
| **Chrome / Edge (Desktop & Android)** | Full | Full | Best experience |
| **Desktop Firefox 130+** | Full | Full (OS codec dependent) | Works cleanly |
| **Safari / iOS 26+** | Full | Full | Works cleanly |
| **Safari / iOS < 26** | Partial (Video only) | Missing | Muted/video-only works; update for audio |
| **Firefox for Android** | Not supported | Not supported | Clear notice shown upfront |

You can inspect our open-source capability detector, bitrate planner, PII blur/pixelate redactor, and Whisper worker directly on [GitHub (MIT License)](https://github.com/gaurav10610/webtoolseasy).

---

## Bonus: Redact API Keys & Burn In Offline Whisper Captions

Before pasting a screen recording onto a public GitHub issue, you can drag blur/pixelate masks directly over API keys, emails, or tokens, run local Whisper transcription (WebGPU with WASM fallback), and burn in styled captions with zero watermark — all inside the same browser tab.

- Also explore our zero-upload Dev Lab: [JWT & JWKS Debugger](https://webtoolseasy.com/tools/jwt-decoder) and [SQL / Local CSV & JSON Data Workbench](https://webtoolseasy.com/tools/sql-practice-editor).
