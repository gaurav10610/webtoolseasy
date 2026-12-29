import { DurableObject } from "cloudflare:workers";

export interface Env {
  SIGNALING_ROOM: DurableObjectNamespace<SignalingRoom>;
  SHARE_BUCKET?: R2Bucket;
  ALLOWED_ORIGINS?: string;
  MAX_CLOUD_MB?: string;
  MAX_BURN_MB?: string;
  GLOBAL_BUCKET_CAP_GB?: string;
  TURN_KEY_ID?: string;
  TURN_API_TOKEN?: string;
  TURNSTILE_SECRET_KEY?: string;
  ADMIN_TAKEDOWN_TOKEN?: string;
}

interface PeerAttachment {
  peerId: string;
  roomId: string;
  metadata?: Record<string, unknown>;
  joinedAt: number;
}

interface SignalMessage {
  type: "join" | "signal" | "leave" | "ping";
  targetPeerId?: string;
  data?: unknown;
  metadata?: Record<string, unknown>;
}

const DEFAULT_ALLOWED_ORIGINS = [
  "https://webtoolseasy.com",
  "https://www.webtoolseasy.com",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

const PUBLIC_STUN_SERVERS = [
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

// Best-effort per-isolate rate limiter (10 uploads / 10 min per IP)
const uploadRateMap = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_UPLOADS = 10;

function getAllowedOrigins(env: Env): string[] {
  const configured = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]));
}

function resolveCorsOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  const allowed = getAllowedOrigins(env);
  if (allowed.includes(origin)) return origin;
  return null;
}

function buildCorsHeaders(
  origin: string | null,
  allowPublic = false,
): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-WTE-Size, X-WTE-TTL-Hours, X-WTE-Burn, X-WTE-Delete-Token, X-Turnstile-Token",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else if (allowPublic) {
    headers["Access-Control-Allow-Origin"] = "*";
  }
  return headers;
}

function generateSecureRoomCode(): { roomId: string; rawCode: string } {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(bytes[i] % chars.length);
  }
  return {
    roomId: `${code.slice(0, 3)}-${code.slice(3)}`,
    rawCode: code,
  };
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function checkUploadRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = (uploadRateMap.get(ip) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS,
  );
  if (prev.length >= RATE_MAX_UPLOADS) {
    uploadRateMap.set(ip, prev);
    return false;
  }
  prev.push(now);
  uploadRateMap.set(ip, prev);
  if (uploadRateMap.size > 2000) {
    for (const [k, list] of uploadRateMap.entries()) {
      const fresh = list.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) uploadRateMap.delete(k);
      else uploadRateMap.set(k, fresh);
    }
  }
  return true;
}

async function verifyTurnstile(
  token: string,
  secret: string,
  ip: string,
): Promise<boolean> {
  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      remoteip: ip,
    });
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
      },
    );
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}

async function readStreamWithByteCap(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel("Payload exceeded server byte limit");
      return null;
    }
    chunks.push(value);
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

// Durable Object handling WebRTC signaling for a specific Room
export class SignalingRoom extends DurableObject {
  private roomId: string = "";

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const peerId =
      url.searchParams.get("peerId")?.slice(0, 64) ||
      crypto.randomUUID().slice(0, 8);
    this.roomId = url.searchParams.get("roomId")?.slice(0, 64) || "default";

    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];

    const attachment: PeerAttachment = {
      peerId,
      roomId: this.roomId,
      joinedAt: Date.now(),
    };

    for (const existing of this.ctx.getWebSockets()) {
      try {
        const existingPeer =
          existing.deserializeAttachment() as PeerAttachment | null;
        if (existingPeer?.peerId === peerId) {
          existing.close(4000, "Superseded by reconnect");
        }
      } catch {
        // Ignore already closed socket
      }
    }

    this.ctx.acceptWebSocket(server, [peerId]);
    server.serializeAttachment(attachment);

    const existingSockets = this.ctx.getWebSockets();
    const existingPeers = existingSockets
      .map((s) => {
        try {
          if (s === server || s.readyState !== 1) return null;
          return s.deserializeAttachment() as PeerAttachment | null;
        } catch {
          return null;
        }
      })
      .filter((p): p is PeerAttachment => Boolean(p && p.peerId !== peerId))
      .map((p) => ({ peerId: p.peerId, metadata: p.metadata }));

    server.send(
      JSON.stringify({
        type: "welcome",
        peerId,
        roomId: this.roomId,
        peers: existingPeers,
      }),
    );

    this.broadcast(
      JSON.stringify({
        type: "peer_joined",
        peerId,
      }),
      peerId,
    );

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(
    ws: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    if (typeof message !== "string" || message.length > 64 * 1024) return;

    let payload: SignalMessage;
    try {
      payload = JSON.parse(message);
    } catch {
      return;
    }

    const currentPeer = ws.deserializeAttachment() as PeerAttachment | null;
    const fromPeerId = currentPeer?.peerId;
    if (!fromPeerId) return;

    switch (payload.type) {
      case "ping":
        ws.send(JSON.stringify({ type: "pong", timestamp: Date.now() }));
        break;

      case "join":
        if (payload.metadata && currentPeer) {
          currentPeer.metadata = payload.metadata;
          ws.serializeAttachment(currentPeer);
          this.broadcast(
            JSON.stringify({
              type: "peer_updated",
              peerId: fromPeerId,
              metadata: payload.metadata,
            }),
            fromPeerId,
          );
        }
        break;

      case "signal":
        if (payload.targetPeerId) {
          const messageToSend = JSON.stringify({
            type: "signal",
            fromPeerId,
            data: payload.data,
          });
          for (const s of this.ctx.getWebSockets()) {
            try {
              const p = s.deserializeAttachment() as PeerAttachment | null;
              if (p?.peerId === payload.targetPeerId) {
                s.send(messageToSend);
              }
            } catch {
              // Ignore disconnected socket
            }
          }
        }
        break;

      case "leave":
        ws.close(1000, "Left room");
        break;
    }
  }

  async webSocketClose(
    ws: WebSocket,
    code: number,
  ): Promise<void> {
    const peer = ws.deserializeAttachment() as PeerAttachment | null;
    if (peer?.peerId && code !== 4000) {
      this.broadcast(
        JSON.stringify({
          type: "peer_left",
          peerId: peer.peerId,
        }),
        peer.peerId,
      );
    }
    try {
      ws.close(code, "Closed by server");
    } catch {
      // Socket may already be closed
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    const peer = ws.deserializeAttachment() as PeerAttachment | null;
    if (peer?.peerId) {
      this.broadcast(
        JSON.stringify({
          type: "peer_left",
          peerId: peer.peerId,
        }),
        peer.peerId,
      );
    }
    try {
      ws.close(1011, "WebSocket error");
    } catch {
      // Ignore
    }
  }

  private broadcast(message: string, excludePeerId?: string): void {
    for (const s of this.ctx.getWebSockets()) {
      try {
        const p = s.deserializeAttachment() as PeerAttachment | null;
        if (excludePeerId && p?.peerId === excludePeerId) continue;
        s.send(message);
      } catch {
        // Socket may have closed
      }
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const corsOrigin = resolveCorsOrigin(request, env);
    const maxCloudMb = Math.min(100, Math.max(10, Number(env.MAX_CLOUD_MB || "100")));
    const maxBurnMb = Math.min(50, Math.max(5, Number(env.MAX_BURN_MB || "50")));
    const globalCapBytes =
      Math.max(1, Number(env.GLOBAL_BUCKET_CAP_GB || "8")) * 1024 * 1024 * 1024;

    const jsonResponse = (
      body: unknown,
      status = 200,
      allowPublic = false,
    ) =>
      new Response(JSON.stringify(body), {
        status,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          ...buildCorsHeaders(corsOrigin, allowPublic),
        },
      });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(corsOrigin, false),
      });
    }

    // Capabilities check (public read)
    if (url.pathname === "/capabilities" && request.method === "GET") {
      return jsonResponse(
        {
          p2p: true,
          cloudR2: Boolean(env.SHARE_BUCKET),
          turnEnabled: Boolean(env.TURN_KEY_ID && env.TURN_API_TOKEN),
          turnstileRequired: Boolean(env.TURNSTILE_SECRET_KEY),
          maxCloudMb: env.SHARE_BUCKET ? maxCloudMb : 0,
          maxBurnMb: env.SHARE_BUCKET ? maxBurnMb : 0,
        },
        200,
        true,
      );
    }

    // Short-lived Cloudflare Realtime TURN credentials (1 TB/mo free egress)
    if (url.pathname === "/turn-credentials" && request.method === "GET") {
      if (!env.TURN_KEY_ID || !env.TURN_API_TOKEN) {
        return jsonResponse({ iceServers: PUBLIC_STUN_SERVERS, relayed: false }, 200, true);
      }
      try {
        const res = await fetch(
          `https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.TURN_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ttl: 3600 }),
          },
        );
        if (!res.ok) {
          return jsonResponse({ iceServers: PUBLIC_STUN_SERVERS, relayed: false }, 200, true);
        }
        const data = (await res.json()) as { iceServers?: unknown };
        const servers = Array.isArray(data.iceServers)
          ? data.iceServers
          : data.iceServers
            ? [data.iceServers]
            : [];
        return jsonResponse(
          {
            iceServers: [...PUBLIC_STUN_SERVERS, ...servers],
            relayed: servers.length > 0,
          },
          200,
          true,
        );
      } catch {
        return jsonResponse({ iceServers: PUBLIC_STUN_SERVERS, relayed: false }, 200, true);
      }
    }

    // Hardened Zero-Knowledge Encrypted Share upload
    if (url.pathname === "/share" && request.method === "POST") {
      if (!env.SHARE_BUCKET) {
        return jsonResponse(
          {
            error:
              "Encrypted cloud vault (Cloudflare R2) is not activated yet. Use Direct P2P DropStream or download the local encrypted .wte package.",
          },
          503,
        );
      }

      if (request.headers.get("Origin") && !corsOrigin) {
        return jsonResponse({ error: "Origin not allowed." }, 403);
      }

      const clientIp =
        request.headers.get("CF-Connecting-IP") || "unknown";
      if (!checkUploadRateLimit(clientIp)) {
        return jsonResponse(
          { error: "Upload rate limit reached. Please wait a few minutes and try again." },
          429,
        );
      }

      if (env.TURNSTILE_SECRET_KEY) {
        const tsToken = request.headers.get("X-Turnstile-Token") || "";
        const valid = await verifyTurnstile(
          tsToken,
          env.TURNSTILE_SECRET_KEY,
          clientIp,
        );
        if (!valid) {
          return jsonResponse(
            { error: "Human verification failed. Please retry." },
            403,
          );
        }
      }

      const burnAfterRead = request.headers.get("X-WTE-Burn") === "1";
      const effectiveMaxBytes =
        (burnAfterRead ? maxBurnMb : maxCloudMb) * 1024 * 1024;

      // Reject oversized Content-Length fast (never rely on X-WTE-Size alone)
      const contentLen = Number(request.headers.get("Content-Length") || "0");
      if (contentLen > effectiveMaxBytes) {
        return jsonResponse(
          {
            error: `Payload exceeds ${burnAfterRead ? maxBurnMb : maxCloudMb} MB vault limit.`,
          },
          413,
        );
      }

      if (!request.body) {
        return jsonResponse({ error: "Empty request body." }, 400);
      }

      // Check global bucket usage soft cap inside free tier (10 GB)
      try {
        const listed = await env.SHARE_BUCKET.list({
          prefix: "shares/",
          limit: 1000,
        });
        let usedBytes = 0;
        for (const obj of listed.objects) {
          usedBytes += obj.size;
        }
        if (usedBytes + Math.max(0, contentLen) > globalCapBytes) {
          return jsonResponse(
            {
              error:
                "Encrypted cloud vault is temporarily at free-tier capacity. Use Direct P2P DropStream or download the local .wte file.",
            },
            507,
          );
        }
      } catch {
        return jsonResponse({ error: "Storage quota check failed." }, 503);
      }

      // Enforce REAL streamed byte cap (prevents spoofed X-WTE-Size bypass)
      const verifiedBytes = await readStreamWithByteCap(
        request.body,
        effectiveMaxBytes,
      );
      if (!verifiedBytes) {
        return jsonResponse(
          {
            error: `Actual payload exceeded ${burnAfterRead ? maxBurnMb : maxCloudMb} MB hard limit.`,
          },
          413,
        );
      }

      const rawTtl = Number(request.headers.get("X-WTE-TTL-Hours") || "24");
      const ttlHours = [1, 24, 72].includes(rawTtl) ? rawTtl : 24;
      const expiresAt = new Date(
        Date.now() + ttlHours * 3600 * 1000,
      ).toISOString();
      const shareId = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
      const deleteToken = crypto.randomUUID().replace(/-/g, "");
      const deleteTokenHash = await sha256Hex(deleteToken);

      await env.SHARE_BUCKET.put(`shares/${shareId}.wte`, verifiedBytes, {
        httpMetadata: { contentType: "application/octet-stream" },
        customMetadata: {
          expiresAt,
          burnAfterRead: burnAfterRead ? "1" : "0",
          deleteTokenHash,
          sizeBytes: String(verifiedBytes.byteLength),
        },
      });

      return jsonResponse({
        id: shareId,
        expiresAt,
        burnAfterRead,
        deleteToken,
        sizeBytes: verifiedBytes.byteLength,
      });
    }

    // Fetch or delete encrypted ciphertext package (.wte)
    const shareMatch = url.pathname.match(/^\/share\/([a-zA-Z0-9_-]{8,64})$/);
    if (shareMatch && request.method === "GET") {
      if (!env.SHARE_BUCKET) {
        return jsonResponse({ error: "Encrypted cloud vault not enabled." }, 503);
      }
      const key = `shares/${shareMatch[1]}.wte`;
      const object = await env.SHARE_BUCKET.get(key);
      if (!object) {
        return jsonResponse({ error: "Share not found or expired." }, 404);
      }

      const expiresAt = object.customMetadata?.expiresAt;
      if (expiresAt && Date.now() > Date.parse(expiresAt)) {
        await env.SHARE_BUCKET.delete(key);
        return jsonResponse({ error: "Share has expired." }, 410);
      }

      const headers = new Headers(buildCorsHeaders(corsOrigin, false));
      headers.set("Content-Type", "application/octet-stream");
      headers.set("Cache-Control", "no-store");
      headers.set("X-Content-Type-Options", "nosniff");
      if (expiresAt) headers.set("X-WTE-Expires-At", expiresAt);

      if (
        object.customMetadata?.burnAfterRead === "1" &&
        object.size <= maxBurnMb * 1024 * 1024
      ) {
        // Safe to buffer because burn-after-read uploads are hard-capped <= 50 MB
        const data = await object.arrayBuffer();
        await env.SHARE_BUCKET.delete(key);
        return new Response(data, { status: 200, headers });
      }

      return new Response(object.body, { status: 200, headers });
    }

    if (shareMatch && request.method === "DELETE") {
      if (!env.SHARE_BUCKET) {
        return jsonResponse({ error: "Encrypted cloud vault not enabled." }, 503);
      }
      const key = `shares/${shareMatch[1]}.wte`;
      const head = await env.SHARE_BUCKET.head(key);
      if (!head) {
        return jsonResponse({ error: "Share not found." }, 404);
      }

      const authHeader = request.headers.get("Authorization") || "";
      const isAdmin = Boolean(
        env.ADMIN_TAKEDOWN_TOKEN &&
          authHeader === `Bearer ${env.ADMIN_TAKEDOWN_TOKEN}`,
      );
      const deleteToken = request.headers.get("X-WTE-Delete-Token") || "";
      const tokenHash = deleteToken ? await sha256Hex(deleteToken) : "";
      const isOwner = Boolean(
        head.customMetadata?.deleteTokenHash &&
          tokenHash === head.customMetadata.deleteTokenHash,
      );

      if (!isAdmin && !isOwner) {
        return jsonResponse({ error: "Unauthorized delete request." }, 403);
      }

      await env.SHARE_BUCKET.delete(key);
      return jsonResponse({ deleted: true, id: shareMatch[1] });
    }

    // Health check
    if (url.pathname === "/health" || url.pathname === "/") {
      return jsonResponse(
        {
          status: "healthy",
          service: "webtoolseasy-signaling",
          timestamp: new Date().toISOString(),
        },
        200,
        true,
      );
    }

    // CSPRNG 6-char room code generator
    if (url.pathname === "/new-room") {
      return jsonResponse(generateSecureRoomCode(), 200, true);
    }

    // WebSocket Room Route: /room/:roomId
    const match = url.pathname.match(/^\/room\/([a-zA-Z0-9_-]+)/);
    if (match) {
      const roomId = match[1].toUpperCase();
      const id = env.SIGNALING_ROOM.idFromName(roomId);
      const roomObject = env.SIGNALING_ROOM.get(id);
      url.searchParams.set("roomId", roomId);
      return roomObject.fetch(new Request(url.toString(), request));
    }

    return jsonResponse({ error: "Not Found" }, 404, true);
  },
};
