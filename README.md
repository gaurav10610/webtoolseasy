# WebToolsEasy — Zero-Upload Browser Media Studio, Encrypted Share & WebRTC P2P Suite

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149eca)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6)](https://www.typescriptlang.org/)
[![Live App](https://img.shields.io/badge/Live-webtoolseasy.com-0284c7)](https://webtoolseasy.com/)
[![GitHub Pages Docs](https://img.shields.io/badge/Docs-GitHub%20Pages-0f766e)](https://gaurav10610.github.io/webtoolseasy/)

**WebToolsEasy** ([webtoolseasy.com](https://webtoolseasy.com)) is an open-source, zero-upload privacy platform combining hardware-accelerated **WebCodecs video compression**, **offline Whisper AI transcription (WebGPU / WASM)**, **client-side AES-256-GCM encrypted sharing**, **direct WebRTC P2P workspaces**, and **96+ client-side developer, PDF, image, and utility tools** (`151` indexed static/SSG routes).

Your media, credentials, and files never touch an upload queue or third-party cloud storage — computation and peer transport happen directly in your browser.

> **Open Source Docs Hub:** Browse architecture deep-dives, all 30 platform compression targets, and Cloudflare Workers self-hosting guides at **[gaurav10610.github.io/webtoolseasy](https://gaurav10610.github.io/webtoolseasy/)**.

---

## Core Workbenches (Live on `webtoolseasy.com`)

| Product | Live Route | What It Does | Browser / Edge Tech |
| :--- | :--- | :--- | :--- |
| **Zero-Upload Media Studio** | [webtoolseasy.com](https://webtoolseasy.com/) & [`/studio`](https://webtoolseasy.com/studio) | Target-size video compression (`9.5 MB` GitHub PRs, `19 MB` Discord, `15.5 MB` WhatsApp HD, `18 MB` Gmail MIME), lossless keyframe trim, `9:16` / `1:1` / `4:5` crop, audio extraction (`MP3` / `WAV` / `M4A` / `Opus`), GIF export | `WebCodecs`, `mediabunny`, `mp4-muxer`, Web Workers |
| **Offline Whisper AI Captions** | [Home](https://webtoolseasy.com/) & [`/media/transcribe-video-to-srt-offline`](https://webtoolseasy.com/media/transcribe-video-to-srt-offline) | Local speech-to-text generating timestamped `.SRT`, `.VTT`, and plain transcripts with zero OpenAI API keys or server uploads | `@huggingface/transformers`, quantized ONNX Whisper (`WebGPU` / `WASM`) |
| **30 Media Format & Limit Presets** | [`/media`](https://webtoolseasy.com/media) | Dedicated target-size & conversion workflows (`Discord`, `GitHub`, `Gmail`, `Outlook`, `Slack`, `WhatsApp`, `YouTube Shorts`, `MOV/MKV/WebM -> MP4`) | Deterministic 6% overhead bitrate planner & SSG presets |
| **Zero-Knowledge Encrypted Vault** | [`/s`](https://webtoolseasy.com/s) | Create and decrypt portable `.wte` AES-256-GCM packages where the 256-bit key lives only in URL `#k=` fragments | `WebCrypto` (`AES-256-GCM`), client-side chunked encryption |
| **DropStream (P2P File Transfer)** | [`/drop`](https://webtoolseasy.com/drop) | Direct browser-to-browser large file transfers & encrypted clipboard/notes without cloud storage caps | `WebRTC DataChannels`, `OPFS` streaming, sequential transfer queues |
| **BeamSuite (OBS Studio Bridge)** | [`/beam`](https://webtoolseasy.com/beam) | Turn any phone or laptop into a `1080p 60fps` wireless camera or screen source with full-bleed `?view=ROOM` OBS Browser Source mode | `WebRTC MediaStream`, torch/flip controls, adaptive bitrates |
| **CodePair (P2P IDE + Sandbox)** | [`/codepair`](https://webtoolseasy.com/codepair) | Real-time P2P collaborative `Monaco` code editor with in-browser `JavaScript`, `TypeScript`, `Python (Pyodide)`, `SQLite WASM`, `Ruby`, `Lua`, `HTML/Markdown` sandbox | `Monaco Editor`, `sql.js`, `WebRTC` sync, WASM runtimes |
| **96+ Browser Utilities** | [`/tools`](https://webtoolseasy.com/tools) | Zero-upload JSON/YAML/XML formatters, PDF merge/split/sign/OCR, image compressor/cropper, JWT decoder, regex tester, calculators | `pdf-lib`, `react-pdf`, `tesseract.js`, `browser-image-compression` |
| **Technical Guides** | [`/blog`](https://webtoolseasy.com/blog) | Deep guides on client-side media processing, cryptography, JWT inspection, PDF privacy, and developer security | `react-markdown`, `remark-gfm`, `Mermaid` |

---

## Popular Target-Size & Offline Media Workflows

WebToolsEasy pre-calculates audio/video bitrate allocations with a **6% container overhead buffer** and platform safety margins (such as Gmail's MIME ~35% Base64 email attachment expansion) so outputs fit on the first pass:

- **Compress Video for GitHub PRs (< 10 MB cap -> `9.5 MB` target):** [webtoolseasy.com/media/compress-video-for-github](https://webtoolseasy.com/media/compress-video-for-github)
- **Compress Video for Discord Free (< 20 MB -> `19 MB` target):** [webtoolseasy.com/media/compress-video-for-discord](https://webtoolseasy.com/media/compress-video-for-discord)
- **Compress Video for WhatsApp HD (`15.5 MB` target):** [webtoolseasy.com/media/compress-video-for-whatsapp](https://webtoolseasy.com/media/compress-video-for-whatsapp)
- **Compress Video for Gmail (< 25 MB MIME-safe -> `18 MB` target):** [webtoolseasy.com/media/compress-video-for-gmail](https://webtoolseasy.com/media/compress-video-for-gmail)
- **Compress Video for Outlook / Email (< 20 MB -> `18 MB` target):** [webtoolseasy.com/media/compress-video-for-outlook](https://webtoolseasy.com/media/compress-video-for-outlook)
- **Compress Video for Slack (< 50 MB -> `48 MB` target):** [webtoolseasy.com/media/compress-video-for-slack](https://webtoolseasy.com/media/compress-video-for-slack)
- **Trim Video Without Re-Encoding (Instant Keyframe Cut):** [webtoolseasy.com/media/trim-video-without-reencoding](https://webtoolseasy.com/media/trim-video-without-reencoding)
- **Crop `9:16` Vertical Video for YouTube Shorts / TikTok / Reels:** [webtoolseasy.com/media/cut-video-for-youtube-shorts](https://webtoolseasy.com/media/cut-video-for-youtube-shorts)
- **Convert `MOV` / `MKV` / `WebM` to `MP4` Offline:** [MOV to MP4](https://webtoolseasy.com/media/mov-to-mp4-online) · [MKV to MP4](https://webtoolseasy.com/media/mkv-to-mp4-online) · [WebM to MP4](https://webtoolseasy.com/media/webm-to-mp4-converter)
- **Extract MP3 / WAV Audio & Offline Whisper `.SRT` Subtitles:** [Extract Audio from MP4](https://webtoolseasy.com/media/extract-audio-from-mp4) · [Transcribe Video to SRT](https://webtoolseasy.com/media/transcribe-video-to-srt-offline)

---

## Architecture Overview

1. **Zero-Server Compute (`WebCodecs`, `WebGPU`, `WASM`, `WebCrypto`)**: Heavy CPU/GPU tasks run in dedicated browser workers inside the user's tab. Even `.wte` file sharing keeps the 256-bit `AES-GCM` key strictly inside the URL fragment (`#k=...`).
2. **Serverless WebRTC Signaling ([`signaling-worker/`](signaling-worker/))**: Rooms (`DropStream`, `BeamSuite`, `CodePair`) coordinate SDP/ICE handshakes through **Cloudflare Workers + Durable Objects** using the WebSocket Hibernation API — costing $0 compute when rooms are idle.
3. **Resilient Cross-Reload Session State ([`src/lib/p2p/p2pState.ts`](src/lib/p2p/p2pState.ts))**: Per-tab peer IDs, signaling deduplication (closing stale sockets cleanly with custom close code `4000`), and sequential OPFS transfer queues survive browser reloads cleanly.
4. **Static-First Edge Delivery**: `175` static/SSG routes built with **Next.js 16 (Turbopack)** and cached via **Cloudflare Smart Tiered Cache** + RSC-safe cache rules (`RSC: 1` bypasses HTML edge cache cleanly).

Read the full technical breakdown in **[ARCHITECTURE.md](ARCHITECTURE.md)** or on **[GitHub Pages](https://gaurav10610.github.io/webtoolseasy/architecture.html)**.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Media & AI:** `mediabunny`, WebCodecs API, `mp4-muxer`, `@huggingface/transformers` (Whisper ONNX), `@breezystack/lamejs`
- **P2P & Real-Time Collaboration:** WebRTC (`RTCPeerConnection`, `RTCDataChannel`, OPFS), Cloudflare Workers + Durable Objects (`signaling-worker/`), Monaco Editor, `sql.js`, Pyodide
- **Documents & Utilities:** `pdf-lib`, `react-pdf`, `tesseract.js`, `browser-image-compression`, `jose`, `mermaid`
- **UI & Styling:** Tailwind CSS, Material UI, dark/light theme adaptation
- **Quality & Deployment:** Vitest (`644+` unit tests), Playwright E2E, ESLint, Vercel, Cloudflare Cache Purge CLI

---

## Quick Start

### Prerequisites

- Node.js `22.x`
- npm `10+`

### 1. Clone & Install

```bash
git clone https://github.com/gaurav10610/webtoolseasy.git
cd webtoolseasy
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Optional environment variables in `.env.local` (never committed):

```env
HOSTNAME=http://localhost:3000
SCREENSHOTS_BASE_URL=/screenshots

# Optional WebRTC signaling override (defaults to public production worker)
NEXT_PUBLIC_SIGNALING_URL=wss://signal.webtoolseasy.com

# Optional analytics / indexing / Cloudflare purge automation
GA_CODE=G-XXXXXXX
INDEXNOW_API_KEY=your-indexnow-key
INDEXNOW_HOST=webtoolseasy.com
CLOUDFLARE_ZONE_ID=your-cloudflare-zone-id
CLOUDFLARE_API_TOKEN=your-cloudflare-purge-token
```

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Self-Host the WebRTC Signaling Worker (Optional)

```bash
cd signaling-worker
npm install
npx wrangler deploy
```

See **[docs/self-hosting.html](https://gaurav10610.github.io/webtoolseasy/self-hosting.html)** for custom signaling domains, Cloudflare Tiered Caching, and Vercel production setup.

---

## Available Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production static/SSG bundle with Turbopack |
| `npm run start` | Serve production Next.js server |
| `npm run lint` | Run ESLint across `src/` and `scripts/` |
| `npm run test:unit` | Run Vitest unit & metadata integrity suite |
| `npm run test:e2e` | Run Playwright end-to-end suite against a built server |
| `npx tsc --noEmit` | Run strict TypeScript typechecking |
| `npm run cf:purge` | Purge modified or full Cloudflare zone edge cache (`--all --force`) |
| `npm run verify:deployment` | Verify production routes serve HTTP `200` after deploy |
| `npm run index:urls` | Submit updated routes via IndexNow / Google Indexing API |

---

## Governance & Contributing

- Architecture Deep Dive: [ARCHITECTURE.md](ARCHITECTURE.md)
- Blog Content System: [BLOG_ARCHITECTURE.md](BLOG_ARCHITECTURE.md)
- Contribution Guide: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security Policy: [SECURITY.md](SECURITY.md)
- Code of Conduct: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- License: [MIT License](LICENSE)

---

## Maintainer

**Gaurav Kumar Yadav**

- Live Product: [https://webtoolseasy.com](https://webtoolseasy.com)
- Open Source Docs: [https://gaurav10610.github.io/webtoolseasy/](https://gaurav10610.github.io/webtoolseasy/)
- GitHub: [https://github.com/gaurav10610](https://github.com/gaurav10610)
- LinkedIn: [https://www.linkedin.com/in/gaurav-kumar-yadav-6125817a/](https://www.linkedin.com/in/gaurav-kumar-yadav-6125817a/)
