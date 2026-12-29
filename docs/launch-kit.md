# WebToolsEasy Phase 3 Distribution & Launch Kit

> Authentic, single-story drafts ready to post from your personal accounts (no spammy "100 tools!" pitches). All links point to live verified pages on `https://webtoolseasy.com` and the MIT repo `https://github.com/gaurav10610/webtoolseasy`.

---

## 1. Hacker News — `Show HN`

**Title:**  
`Show HN: Zero-upload browser video studio (WebCodecs + PII blur + offline Whisper)`

**URL:**  
`https://webtoolseasy.com`

**First Comment:**
> Hi HN! I built WebToolsEasy as an MIT-licensed, zero-upload browser Media Studio for the workflows I got tired of paying cloud converters for (or leaking private screen recordings to):
>
> - **Exact target-size compression** (GitHub PR 9.5 MB under the 10 MB cap, Discord Free 19 MB under 20 MB, Gmail/Outlook MIME-safe 18 MB under 25 MB) using WebCodecs + Mediabunny with a 6% muxing overhead margin and adaptive resolution scaling.
> - **PII blur/pixelate/solid masks** — drag straight over API keys, emails, or tokens in a bug-demo clip before exporting.
> - **Offline Whisper AI captions** via Transformers.js (WebGPU with WASM fallback) — export `.SRT`/`.VTT` or burn styled captions directly onto the video with zero watermarks.
> - **Direct P2P tools** (DropStream file transfer, BeamSuite 1:1 phone-to-OBS cam, CodePair collaborative IDE) powered by a tiny Cloudflare Durable Objects signaling worker.
> - Also includes a local Dev Lab (JWT/JWKS signature verifier, SQLite WASM editor with local CSV/JSON import, real client-side PDF-to-`.docx` generator).
>
> Everything stays on your device — zero uploads, no accounts, no watermarks. Note that Firefox for Android doesn't ship WebCodecs yet and iOS Safari < 26 lacks full audio WebCodecs, so the UI detects capabilities upfront and warns clearly.
>
> Source (MIT): https://github.com/gaurav10610/webtoolseasy  
> Technical write-up (bitrate formula & limits): https://webtoolseasy.com/blog/webcodecs-video-compression-benchmarks  
>
> Would love feedback on encoding edge cases, codec quirks on your device, or presets you'd like added!

---

## 2. Reddit Drafts (Tailored Per Community)

### A. `r/webdev` & `r/opensource`
**Title:** `I built an MIT-licensed browser tool that blurs API keys/PII and compresses screen recordings under GitHub's 10 MB PR limit (WebCodecs, zero upload)`

**Body:**
> Sharing a free open-source tool I've been iterating on: **WebToolsEasy** (`https://webtoolseasy.com/media/compress-video-for-github`).
>
> I got tired of uploading bug-repro clips to random online converters just to get under GitHub's 10 MB PR limit — or accidentally leaking an email/token in the corner of a screencast.
>
> What it does entirely in-browser (zero server uploads, no watermarks):
> - Hardware-accelerated **WebCodecs + Mediabunny** target-size compression (reserves 6% MP4 muxing overhead + scales resolution only when bitrate gets tight)
> - Drag-to-draw **pixelate / blur / solid masks** over sensitive areas before exporting
> - Local **Whisper AI captions** (`.SRT` / `.VTT` or burned-in with 3 styles)
> - Plus a side Dev Lab: **JWT/JWKS local verifier**, **SQL WASM + CSV/JSON import**, and **real OpenXML PDF-to-`.docx`**
>
> GitHub (MIT): https://github.com/gaurav10610/webtoolseasy  
> Write-up on the bitrate math: https://webtoolseasy.com/blog/webcodecs-video-compression-benchmarks

### B. `r/discordapp`
**Title:** `Free no-upload Discord video compressor (hits 19 MB under the 20 MB free cap, no watermarks)`

**Body:**
> Made a free browser compressor preset specifically for Discord's **20 MB free limit** (targets 19 MB so MP4 container overhead doesn't trip the limit — and also has a 9.5 MB preset for strict webhooks/servers):
> https://webtoolseasy.com/media/compress-video-for-discord
>
> Runs 100% locally in Chrome/Edge/Firefox 130+/Safari 26+ using WebCodecs hardware encoding — nothing gets uploaded, no watermarks, no signup, MIT open source on GitHub.

### C. `r/VideoEditing`
**Title:** `Open-source browser alternative for quick trimming, target-MB compression & offline Whisper burned-in captions (no watermark)`

**Body:**
> For quick jobs where you don't want to open DaVinci or pay Kapwing/VEED just to compress a clip or add captions, I built an MIT-licensed browser studio: https://webtoolseasy.com
>
> - Zero uploads (WebCodecs GPU acceleration)
> - Lossless stream-copy trim + 9:16/1:1/4:5 crop
> - Local Whisper AI `.SRT`/`.VTT` + 3 burned-in caption styles (no watermark)
> - Blur/pixelate redaction boxes
> - Before/after proof card showing size saved & local encode time

### D. `r/dataengineering`
**Title:** `Zero-upload browser SQL workbench — drop local CSV/JSON files and query instantly in WASM`

**Body:**
> If you ever need to run quick SQL aggregations on a sensitive CSV or JSON export without uploading it to a cloud notebook, I updated my free browser SQL lab: https://webtoolseasy.com/tools/sql-practice-editor
>
> - Drag & drop local `.csv` / `.json` files straight into browser WASM memory (0 bytes uploaded)
> - Built-in sample datasets (SaaS metrics, e-commerce orders, CWV logs)
> - MIT open source: https://github.com/gaurav10610/webtoolseasy

---

## 3. Dev.to / Hashnode Cross-Post
- **Canonical URL:** `https://webtoolseasy.com/blog/webcodecs-video-compression-benchmarks` *(critical so Google credits your main domain!)*
- **Source:** Copy verbatim from `src/data/blog/content/webcodecs-video-compression-benchmarks.md`
- **Tags:** `webdev`, `opensource`, `javascript`, `webcodecs`

---

## 4. AlternativeTo Submission
- **Name:** `WebToolsEasy`
- **URL:** `https://webtoolseasy.com`
- **License:** Free, Open Source (MIT)
- **Tags:** Zero-upload, Client-side, Video Compressor, Privacy-focused, WebCodecs, WebRTC
- **List as Alternative To:** Kapwing, VEED.io, Clideo, FreeConvert, 8mb.video, Loom, Wormhole

---

## 5. Product Hunt Launch Draft
- **Tagline:** `Open-source, zero-upload video studio & offline Whisper AI`
- **Description:** `Record, blur API keys/PII, compress to exact caps (GitHub 9.5 MB, Discord 19 MB, Gmail 18 MB), burn in local Whisper AI captions, and share privately over P2P — zero uploads, zero watermarks, MIT open source.`
- **Topics:** Open Source, Developer Tools, Video, Privacy
