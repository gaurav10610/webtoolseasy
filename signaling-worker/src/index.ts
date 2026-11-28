import { DurableObject } from "cloudflare:workers";

export interface Env {
  SIGNALING_ROOM: DurableObjectNamespace<SignalingRoom>;
  SHARE_BUCKET?: R2Bucket;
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

// Durable Object handling WebRTC signaling for a specific Room
export class SignalingRoom extends DurableObject {
  private roomId: string = "";

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Ensure WebSocket upgrade request
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const peerId = url.searchParams.get("peerId") || crypto.randomUUID().slice(0, 8);
    this.roomId = url.searchParams.get("roomId") || "default";

    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];

    const attachment: PeerAttachment = {
      peerId,
      roomId: this.roomId,
      joinedAt: Date.now(),
    };

    // Deduplicate stale WebSocket connections sharing the same peerId (e.g. rapid page reload)
    for (const existing of this.ctx.getWebSockets()) {
      try {
        const existingPeer = existing.deserializeAttachment() as PeerAttachment | null;
        if (existingPeer?.peerId === peerId) {
          existing.close(4000, "Superseded by reconnect");
        }
      } catch {
        // Ignore already closed socket
      }
    }

    // Accept WebSocket with tag = peerId for O(1) lookup
    this.ctx.acceptWebSocket(server, [peerId]);
    server.serializeAttachment(attachment);

    // Notify the newly connected peer about their assigned peerId and current peers in room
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
      })
    );

    // Broadcast "peer_joined" to other peers in this room
    this.broadcast(
      JSON.stringify({
        type: "peer_joined",
        peerId,
      }),
      peerId
    );

    return new Response(null, { status: 101, webSocket: client });
  }

  // WebSocket message received (wakes up from hibernation)
  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string") return;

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
          // Broadcast updated metadata
          this.broadcast(
            JSON.stringify({
              type: "peer_updated",
              peerId: fromPeerId,
              metadata: payload.metadata,
            }),
            fromPeerId
          );
        }
        break;

      case "signal":
        // Direct WebRTC signaling packet (SDP offer/answer or ICE candidate)
        if (payload.targetPeerId) {
          const messageToSend = JSON.stringify({
            type: "signal",
            fromPeerId,
            data: payload.data,
          });
          const allSockets = this.ctx.getWebSockets();
          for (const s of allSockets) {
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

  // WebSocket closed (handles cleanup and informs remaining peers)
  async webSocketClose(ws: WebSocket, code: number, reason: string, wasClean: boolean): Promise<void> {
    const peer = ws.deserializeAttachment() as PeerAttachment | null;
    // Skip peer_left notification when this socket was explicitly superseded by a rapid reconnect (4000)
    if (peer?.peerId && code !== 4000) {
      this.broadcast(
        JSON.stringify({
          type: "peer_left",
          peerId: peer.peerId,
        }),
        peer.peerId
      );
    }
    try {
      ws.close(code, "Closed by server");
    } catch {
      // Socket may already be closed
    }
  }

  async webSocketError(ws: WebSocket, error: unknown): Promise<void> {
    const peer = ws.deserializeAttachment() as PeerAttachment | null;
    if (peer?.peerId) {
      this.broadcast(
        JSON.stringify({
          type: "peer_left",
          peerId: peer.peerId,
        }),
        peer.peerId
      );
    }
    try {
      ws.close(1011, "WebSocket error");
    } catch {
      // Ignore
    }
  }

  private broadcast(message: string, excludePeerId?: string): void {
    const sockets = this.ctx.getWebSockets();
    for (const s of sockets) {
      try {
        const p = s.deserializeAttachment() as PeerAttachment | null;
        if (excludePeerId && p?.peerId === excludePeerId) {
          continue;
        }
        s.send(message);
      } catch {
        // Socket may have closed
      }
    }
  }
}

// Worker router entry point
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "*",
        },
      });
    }

    const corsJson = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store",
        },
      });

    // Capabilities check (lets client know whether Cloudflare R2 vault is bound)
    if (url.pathname === "/capabilities" && request.method === "GET") {
      return corsJson({
        p2p: true,
        cloudR2: Boolean(env.SHARE_BUCKET),
        maxCloudMb: env.SHARE_BUCKET ? 500 : 0,
      });
    }

    // Upload zero-knowledge ciphertext package (.wte) to R2 with TTL + optional burn-after-read
    if (url.pathname === "/share" && request.method === "POST") {
      if (!env.SHARE_BUCKET) {
        return corsJson(
          {
            error:
              "Encrypted cloud vault (Cloudflare R2) is not activated yet on this worker. Use Direct P2P transfer or download the local encrypted .wte package.",
          },
          503,
        );
      }

      const declaredSize = Number(request.headers.get("X-WTE-Size") || "0");
      const maxBytes = 500 * 1024 * 1024;
      if (declaredSize > maxBytes) {
        return corsJson({ error: "Payload exceeds 500 MB encrypted vault cap." }, 413);
      }

      const rawTtl = Number(request.headers.get("X-WTE-TTL-Hours") || "24");
      const ttlHours = [1, 24, 72].includes(rawTtl) ? rawTtl : 24;
      const burnAfterRead = request.headers.get("X-WTE-Burn") === "1";
      const expiresAt = new Date(Date.now() + ttlHours * 3600 * 1000).toISOString();
      const shareId = crypto.randomUUID().replace(/-/g, "").slice(0, 16);

      if (!request.body) {
        return corsJson({ error: "Empty request body." }, 400);
      }

      await env.SHARE_BUCKET.put(`shares/${shareId}.wte`, request.body, {
        httpMetadata: { contentType: "application/octet-stream" },
        customMetadata: {
          expiresAt,
          burnAfterRead: burnAfterRead ? "1" : "0",
        },
      });

      return corsJson({
        id: shareId,
        expiresAt,
        burnAfterRead,
      });
    }

    // Fetch encrypted ciphertext package (.wte) from R2
    const shareMatch = url.pathname.match(/^\/share\/([a-zA-Z0-9_-]{8,64})$/);
    if (shareMatch && request.method === "GET") {
      if (!env.SHARE_BUCKET) {
        return corsJson({ error: "Encrypted cloud vault not enabled." }, 503);
      }
      const key = `shares/${shareMatch[1]}.wte`;
      const object = await env.SHARE_BUCKET.get(key);
      if (!object) {
        return corsJson({ error: "Share not found or expired." }, 404);
      }

      const expiresAt = object.customMetadata?.expiresAt;
      if (expiresAt && Date.now() > Date.parse(expiresAt)) {
        await env.SHARE_BUCKET.delete(key);
        return corsJson({ error: "Share has expired." }, 410);
      }

      const headers = new Headers();
      headers.set("Content-Type", "application/octet-stream");
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Cache-Control", "no-store");
      if (expiresAt) headers.set("X-WTE-Expires-At", expiresAt);

      if (object.customMetadata?.burnAfterRead === "1") {
        // Consume body before deleting on Worker so download completes reliably
        const data = await object.arrayBuffer();
        await env.SHARE_BUCKET.delete(key);
        return new Response(data, { status: 200, headers });
      }

      return new Response(object.body, { status: 200, headers });
    }

    // Health check
    if (url.pathname === "/health" || url.pathname === "/") {
      return new Response(
        JSON.stringify({
          status: "healthy",
          service: "webtoolseasy-signaling",
          timestamp: new Date().toISOString(),
        }),
        {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    // Generate easy 6-digit alphanumeric room code (e.g. 734-921 or P2P-892)
    if (url.pathname === "/new-room") {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let code = "";
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const formatted = `${code.slice(0, 3)}-${code.slice(3)}`;
      return new Response(
        JSON.stringify({
          roomId: formatted,
          rawCode: code,
        }),
        {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    // WebSocket Room Route: /room/:roomId
    const match = url.pathname.match(/^\/room\/([a-zA-Z0-9_-]+)/);
    if (match) {
      const roomId = match[1].toUpperCase();
      const id = env.SIGNALING_ROOM.idFromName(roomId);
      const roomObject = env.SIGNALING_ROOM.get(id);

      // Pass query params and forward to the Durable Object
      url.searchParams.set("roomId", roomId);
      return roomObject.fetch(new Request(url.toString(), request));
    }

    return new Response("Not Found", { status: 404 });
  },
};
