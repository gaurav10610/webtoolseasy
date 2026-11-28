# WebToolsEasy Architecture

WebToolsEasy is engineered around a strict **zero-upload, local-compute** model paired with stateless edge delivery and serverless WebRTC signaling.

```
+-------------------------------------------------------------------------+
| Browser Client (Zero-Upload Execution Layer)                            |
|                                                                         |
|  * Media Studio: WebCodecs / mediabunny / mp4-muxer / Web Workers       |
|  * Offline AI: @huggingface/transformers (ONNX Whisper via WebGPU/WASM) |
|  * Crypto Vault: WebCrypto AES-256-GCM (.wte envelope + #k= fragment)   |
|  * P2P Workspaces: WebRTC MediaStreams + DataChannels + OPFS Streaming  |
|  * Sandbox IDE: Monaco + Pyodide + sql.js (SQLite WASM)                 |
+--------------------+----------------------------------+-----------------+
                     | 1. Static HTML / JS / WASM       | 2. WebSocket SDP/ICE
                     v                                  v
+----------------------------------+   +----------------------------------+
| Cloudflare CDN + Vercel Static   |   | Cloudflare Workers +             |
| (webtoolseasy.com)               |   | Durable Objects (signaling-worker)
|                                  |   |                                  |
| * Smart Tiered Cache             |   | * WebSocket Hibernation API      |
| * RSC-safe cache rules (RSC: 1)  |   | * Per-room isolated DO rooms     |
| * 175 static / SSG Next routes   |   | * Duplicate-tab close code 4000  |
+----------------------------------+   +----------------------------------+
```

---

## 1. Zero-Upload Media Studio (`src/lib/media-studio/`)

- **Hardware-Accelerated Encoding (`mediabunnyEngine.ts`)**: Uses browser WebCodecs (`VideoEncoder`, `VideoDecoder`, `AudioEncoder`) via `mediabunny` and `mp4-muxer` without round-tripping video frames to any server.
- **Deterministic Size Targeting (`bitrate.ts`)**: Reserving a **6% container & muxing overhead** buffer, the bitrate planner calculates per-second video and audio targets to land reliably beneath strict limits (`9.5 MB` GitHub PR, `19 MB` Discord Free, `15.5 MB` WhatsApp HD, `18 MB` Gmail MIME-safe below `25 MB` after Base64 expansion, `48 MB` Slack).
- **Even-Pixel Aspect Ratio Cropping**: Outputs for vertical social presets (`9:16` Shorts/Reels, `1:1` square, `4:5` portrait) enforce even pixel alignment for clean H.264/HEVC codec compatibility.
- **Offline Whisper AI (`whisperClient.ts`)**: Loads quantized ONNX Whisper models in a background Worker via `@huggingface/transformers`, running on WebGPU where available and seamlessly falling back to WASM to emit `.SRT`, `.VTT`, and plain transcripts.
- **30 Research-Backed Presets (`presets.ts`)**: Statically rendered at `/media/[slug]` with `FAQPage`, `HowTo`, and `SoftwareApplication` JSON-LD schemas plus technical specification comparison tables.

---

## 2. Zero-Knowledge Encrypted Vault (`src/lib/share/` & `src/app/s/`)

- **Client-Side `.wte` Encryption**: Blobs are chunked and encrypted locally in browser memory via **WebCrypto `AES-256-GCM`**.
- **Fragment-Only Key Isolation**: The 256-bit Base64URL key is placed strictly inside the URL fragment (`#k=...`), which browsers do not transmit in HTTP request lines or Referer headers to origin servers.
- **Offline Portability**: Users can save encrypted `.wte` packages locally and decrypt them offline later on `/s`.

---

## 3. WebRTC P2P Suite & Serverless Signaling

- **Cloudflare Durable Objects (`signaling-worker/src/index.ts`)**:
  - Uses the **WebSocket Hibernation API**, assigning each room code to its own isolated Durable Object with **$0 idle memory/compute**.
  - Enforces clean peer session deduplication when a peer reconnects or reloads (closing superseded sockets with WebSocket close code `4000` so clients do not enter reconnect loops).
- **Resilient Client State (`src/lib/p2p/p2pState.ts`)**:
  - Per-tab session identities (`sessionStorage`) + room metadata recovery (`localStorage`) let DropStream, BeamSuite, and CodePair preserve room state across page refreshes and clear cleanly when explicitly leaving a room.
- **Applications**:
  - **DropStream (`/drop`)**: Sequential WebRTC DataChannel file queues with cancellation controls, 0-byte edge handling, and direct **Origin Private File System (OPFS)** streaming for multi-gigabyte files.
  - **BeamSuite (`/beam`)**: Adaptive `1080p60`/`720p60` studio camera and screen sharing (`track.onended` auto-cleanup), responsive normal receiver view, and full-bleed viewport (`fixed inset-0 w-dvw h-dvh`) **OBS Browser Source Clean View (`?view=ROOM`)**.
  - **CodePair (`/codepair`)**: Shared `Monaco` editor synced via WebRTC DataChannels, preserving host state against joiner `HELLO` races and bundling local execution runtimes (`JavaScript`, `TypeScript`, `Python` via Pyodide, `SQL` via SQLite WASM, `Ruby`, `Lua`, `HTML/Markdown` sandbox).

---

## 4. Edge Caching & Deployment Automation (`scripts/`)

- **Vercel + Next.js 16 SSG (`175` routes, `151` sitemap URLs)**: Every preset, tool, category, and engineering guide pre-renders into lightweight static HTML.
- **RSC-Safe Cloudflare Edge Caching**: Configured with Cloudflare Smart Tiered Cache and Cache Rules that cache static HTML, XML sitemaps, and manifests while keeping Next.js App Router RSC payload requests (`RSC: 1` header or `?_rsc=` query) `DYNAMIC` to prevent payload/HTML cache collisions.
- **Automated Purge & Health Verification**:
  - `npm run cf:purge -- --all --force` (`scripts/purge-cloudflare-cache.ts`) invalidates updated routes or the full Cloudflare zone via scoped API token (`CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN`).
  - `npm run verify:deployment` (`scripts/verify-deployment-live.ts`) polls production routes until all canonical targets return HTTP `200`.
