"use client";

/**
 * CodePair P2P WebRTC Client
 * Enables 100% Zero-Cloud, Real-Time Collaborative Pair Programming.
 * Synchronizes code deltas, cursor positions, selections, and language modes directly via RTCDataChannel.
 */

import { P2PPersistence } from "@/lib/p2p/p2pState";

const DEFAULT_SIGNALING_URL =
  process.env.NEXT_PUBLIC_SIGNALING_SERVER ||
  "wss://webtoolseasy-signaling.gaurav10610.workers.dev";

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
    { urls: "stun:stun.services.mozilla.com" },
  ],
  iceCandidatePoolSize: 10,
};

export type CodePairStatus =
  | "disconnected"
  | "connecting_signaling"
  | "in_room"
  | "connecting_peer"
  | "connected"
  | "reconnecting"
  | "error";

export interface RemoteCursorState {
  peerId: string;
  username: string;
  color: string;
  line: number;
  column: number;
  selection?: {
    startLine: number;
    startColumn: number;
    endLine: number;
    endColumn: number;
  } | null;
}

export type CodePairMessage =
  | { type: "HELLO"; peerId: string; username: string; color: string }
  | { type: "DOC_SYNC_REQ" }
  | { type: "DOC_SYNC_RES"; code: string; language: string; version: number }
  | { type: "CODE_CHANGE"; code: string; version: number }
  | { type: "CURSOR_MOVE"; cursor: RemoteCursorState }
  | { type: "LANG_CHANGE"; language: string };

export interface CodePairCallbacks {
  onStatusChange?: (status: CodePairStatus) => void;
  onPeerConnected?: (peer: { peerId: string; username: string; color: string }) => void;
  onPeerDisconnected?: () => void;
  onRemoteCodeChange?: (code: string, version: number) => void;
  onRemoteCursor?: (cursor: RemoteCursorState) => void;
  onRemoteLanguageChange?: (language: string) => void;
  onDocSyncRequired?: () => { code: string; language: string; version: number };
  onError?: (errorMessage: string) => void;
}

export class CodePairClient {
  public roomId: string = "";
  public peerId: string;
  public username: string;
  public userColor: string;
  public status: CodePairStatus = "disconnected";

  private ws: WebSocket | null = null;
  private pc: RTCPeerConnection | null = null;
  private dataChannel: RTCDataChannel | null = null;
  private remotePeerId: string | null = null;
  private isInitiator: boolean = false;
  private candidateQueue: RTCIceCandidateInit[] = [];
  private isSettingRemoteDescription: boolean = false;
  private reconnectAttempts: number = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isManualLeave: boolean = false;
  private callbacks: CodePairCallbacks = {};
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private lastError: string = "";
  private cleanupNetworkListeners?: () => void;

  constructor(
    username?: string,
    userColor?: string,
    callbacks?: CodePairCallbacks
  ) {
    this.peerId = P2PPersistence.getOrCreateTabPeerId("codepair");
    this.username = username || `Dev_${Math.floor(100 + Math.random() * 900)}`;
    this.userColor = userColor || this.getRandomColor();
    if (callbacks) {
      this.callbacks = callbacks;
    }
    this.attachNetworkListeners();
  }

  private attachNetworkListeners(): void {
    if (typeof window === "undefined" || this.cleanupNetworkListeners) return;
    const onOffline = () => {
      if (!this.isManualLeave && this.roomId) {
        this.lastError = "Network offline — waiting for connection to resume.";
        this.callbacks.onError?.(this.lastError);
        if (this.status !== "connected") {
          this.setStatus("reconnecting");
        }
      }
    };
    const onOnline = () => {
      if (!this.isManualLeave && this.roomId) {
        this.reconnectAttempts = 0;
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
          void this.joinRoom(this.roomId);
        } else if (this.pc && this.pc.iceConnectionState === "disconnected") {
          try {
            this.pc.restartIce();
          } catch {}
        }
      }
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    this.cleanupNetworkListeners = () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }

  public getDiagnostics() {
    const wsStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    return {
      peerId: this.peerId || undefined,
      wsState: this.ws ? wsStates[this.ws.readyState] || "UNKNOWN" : "CLOSED",
      rtcState: this.pc?.connectionState || "none",
      iceState: this.pc?.iceConnectionState || "none",
      lastError: this.lastError || undefined,
    };
  }

  private getRandomColor(): string {
    const colors = [
      "#3B82F6", // Blue
      "#10B981", // Emerald
      "#8B5CF6", // Purple
      "#F59E0B", // Amber
      "#EC4899", // Pink
      "#06B6D4", // Cyan
      "#EF4444", // Red
      "#14B8A6", // Teal
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  public setCallbacks(callbacks: CodePairCallbacks): void {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  private setStatus(status: CodePairStatus): void {
    this.status = status;
    this.callbacks.onStatusChange?.(status);
  }

  // Generate random room code: CP-XXXXXX
  public static generateRoomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `CP-${code.slice(0, 3)}-${code.slice(3)}`;
  }

  public async joinRoom(roomId: string): Promise<void> {
    this.roomId = P2PPersistence.normalizeRoomCode(roomId);
    if (!this.roomId) {
      this.callbacks.onError?.("Please enter a valid room code.");
      return;
    }
    this.isManualLeave = false;
    this.lastError = "";
    this.attachNetworkListeners();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }

    this.setStatus("connecting_signaling");

    const wsUrl = `${DEFAULT_SIGNALING_URL}/room/${encodeURIComponent(this.roomId)}?peerId=${encodeURIComponent(
      this.peerId
    )}`;

    try {
      this.ws = new WebSocket(wsUrl);
    } catch (err) {
      this.lastError = `Signaling connection failed: ${err}`;
      this.setStatus("error");
      this.callbacks.onError?.(this.lastError);
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.lastError = "";
      this.sendSignaling({
        type: "join",
        metadata: {
          peerId: this.peerId,
          username: this.username,
          color: this.userColor,
        },
      });
      this.startHeartbeat();
    };

    this.ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        await this.handleSignalingMessage(msg);
      } catch (err) {
        console.error("[CodePair Signaling Error]", err);
      }
    };

    this.ws.onerror = () => {
      if (!this.isManualLeave) {
        this.lastError = "Signaling connection interrupted — attempting reconnect.";
        if (!(this.dataChannel && this.dataChannel.readyState === "open")) {
          this.setStatus("reconnecting");
        }
      }
    };

    this.ws.onclose = () => {
      this.stopHeartbeat();
      if (this.isManualLeave) {
        this.setStatus("disconnected");
        return;
      }
      if (this.dataChannel && this.dataChannel.readyState === "open") {
        console.warn("[CodePair] WS closed but DataChannel is open. Attempting background reconnect...");
      } else {
        this.setStatus("reconnecting");
      }
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (this.isManualLeave || !this.roomId) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      this.lastError = "Network offline — waiting for connection to resume.";
      this.callbacks.onError?.(this.lastError);
      if (!(this.dataChannel && this.dataChannel.readyState === "open")) {
        this.setStatus("reconnecting");
      }
      return;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.reconnectAttempts >= 8) {
      console.warn("[CodePair] Max reconnect attempts reached.");
      this.lastError = "Could not reach signaling server after multiple attempts. Click Reconnect to retry.";
      this.callbacks.onError?.(this.lastError);
      this.setStatus("error");
      return;
    }
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 8000);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      if (!this.isManualLeave && this.roomId) {
        console.log(`[CodePair] Reconnecting to room ${this.roomId} (attempt ${this.reconnectAttempts})...`);
        void this.joinRoom(this.roomId);
      }
    }, delay);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      this.sendSignaling({ type: "ping" });
    }, 20000);
  }

  private stopHeartbeat(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private sendSignaling(msg: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private async handleSignalingMessage(msg: Record<string, unknown>): Promise<void> {
    switch (msg.type) {
      case "welcome": {
        if (msg.peerId) {
          this.peerId = msg.peerId as string;
        }
        if (!(this.dataChannel && this.dataChannel.readyState === "open")) {
          this.setStatus("in_room");
        }
        const peers = (msg.peers as Array<{ peerId: string }>) || [];
        if (peers.length > 0) {
          const hostPeerId = peers[0].peerId;
          const alreadyOpen =
            this.remotePeerId === hostPeerId &&
            this.dataChannel?.readyState === "open";
          if (!alreadyOpen) {
            this.remotePeerId = hostPeerId;
            this.isInitiator = true;
            this.setStatus("connecting_peer");
            await this.initPeerConnection(true);
          }
        }
        break;
      }

      case "peer_joined": {
        const newPeerId = msg.peerId as string;
        if (newPeerId && newPeerId !== this.peerId) {
          if (this.remotePeerId && this.remotePeerId !== newPeerId) {
            this.handlePeerDisconnected();
          }
          this.remotePeerId = newPeerId;
          this.isInitiator = false;
          this.setStatus("connecting_peer");
          await this.initPeerConnection(false);
        }
        break;
      }

      case "signal": {
        const fromPeerId = msg.fromPeerId as string;
        if (!this.remotePeerId || this.remotePeerId !== fromPeerId) {
          this.remotePeerId = fromPeerId;
        }

        const data = msg.data as { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
        if (data.sdp) {
          if (data.sdp.type === "offer") {
            this.isInitiator = false;
            if (!this.pc || this.pc.signalingState !== "stable") {
              this.setStatus("connecting_peer");
              await this.initPeerConnection(false);
            }
          } else if (!this.pc) {
            break;
          }

          this.isSettingRemoteDescription = true;
          try {
            await this.pc!.setRemoteDescription(new RTCSessionDescription(data.sdp));
          } finally {
            this.isSettingRemoteDescription = false;
          }

          // Drain queued candidates safely
          while (this.candidateQueue.length > 0) {
            const cand = this.candidateQueue.shift();
            if (cand && this.pc) {
              try {
                await this.pc.addIceCandidate(new RTCIceCandidate(cand));
              } catch (e) {
                console.warn("[CodePair] Ignored stale queued ICE candidate", e);
              }
            }
          }

          if (data.sdp.type === "offer") {
            const answer = await this.pc!.createAnswer();
            await this.pc!.setLocalDescription(answer);
            this.sendSignaling({
              type: "signal",
              fromPeerId: this.peerId,
              targetPeerId: fromPeerId,
              data: { sdp: this.pc!.localDescription || answer },
            });
          }
        } else if (data.candidate) {
          if (this.pc && this.pc.remoteDescription && !this.isSettingRemoteDescription) {
            try {
              await this.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch (e) {
              console.warn("[CodePair] Failed to add ICE candidate", e);
            }
          } else {
            this.candidateQueue.push(data.candidate);
          }
        }
        break;
      }

      case "peer_left": {
        this.handlePeerDisconnected();
        break;
      }
    }
  }

  private async initPeerConnection(isInitiator: boolean): Promise<void> {
    this.candidateQueue = [];
    this.isSettingRemoteDescription = false;
    if (this.dataChannel) {
      this.dataChannel.onopen = null;
      this.dataChannel.onclose = null;
      this.dataChannel.onmessage = null;
      this.dataChannel.onerror = null;
      try {
        this.dataChannel.close();
      } catch {}
      this.dataChannel = null;
    }
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.oniceconnectionstatechange = null;
      this.pc.onconnectionstatechange = null;
      this.pc.ondatachannel = null;
      try {
        this.pc.close();
      } catch {}
      this.pc = null;
    }

    this.pc = new RTCPeerConnection(RTC_CONFIG);

    this.pc.onicecandidate = (event) => {
      if (event.candidate && this.remotePeerId) {
        this.sendSignaling({
          type: "signal",
          fromPeerId: this.peerId,
          targetPeerId: this.remotePeerId,
          data: { candidate: event.candidate.toJSON() },
        });
      }
    };

    this.pc.oniceconnectionstatechange = () => {
      if (!this.pc) return;
      if (this.pc.iceConnectionState === "disconnected") {
        if (this.status === "connected") {
          this.setStatus("reconnecting");
        }
      } else if (this.pc.iceConnectionState === "failed") {
        console.warn("[CodePair WebRTC] ICE connection failed, restarting ICE...");
        try {
          this.pc.restartIce();
        } catch {}
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (!this.pc) return;
      const state = this.pc.connectionState;
      console.log(`[CodePair WebRTC] Connection state: ${state}`);
      if (state === "connected" && this.dataChannel?.readyState === "open") {
        this.setStatus("connected");
      } else if (state === "disconnected") {
        if (this.status === "connected" || this.status === "connecting_peer") {
          this.setStatus("reconnecting");
          try {
            this.pc.restartIce();
          } catch {}
        }
      } else if (state === "failed" || state === "closed") {
        this.handlePeerDisconnected();
      }
    };

    if (isInitiator) {
      this.dataChannel = this.pc.createDataChannel("codepair_sync", {
        ordered: true,
      });
      this.setupDataChannel(this.dataChannel);

      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      this.sendSignaling({
        type: "signal",
        fromPeerId: this.peerId,
        targetPeerId: this.remotePeerId!,
        data: { sdp: this.pc.localDescription || offer },
      });
    } else {
      this.pc.ondatachannel = (event) => {
        this.dataChannel = event.channel;
        this.setupDataChannel(this.dataChannel);
      };
    }
  }

  private setupDataChannel(channel: RTCDataChannel): void {
    channel.onopen = () => {
      console.log("[CodePair DataChannel] OPEN! Peer-to-Peer direct link established.");
      this.setStatus("connected");

      // Send HELLO with username & color
      this.sendData({
        type: "HELLO",
        peerId: this.peerId,
        username: this.username,
        color: this.userColor,
      });

      // Only the newly joining peer requests document state from the host
      if (this.isInitiator) {
        this.sendData({ type: "DOC_SYNC_REQ" });
      }
    };

    channel.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as CodePairMessage;
        this.handleDataMessage(msg);
      } catch (err) {
        console.error("[CodePair Data Parse Error]", err);
      }
    };

    channel.onclose = () => {
      console.log("[CodePair DataChannel] Closed.");
      this.handlePeerDisconnected();
    };

    channel.onerror = (event: Event) => {
      const errorEvent = event as RTCErrorEvent;
      const detail = errorEvent?.error?.message || "Transport closed";
      if (
        channel.readyState === "closing" ||
        channel.readyState === "closed" ||
        !this.pc ||
        this.pc.connectionState === "closed" ||
        this.pc.connectionState === "disconnected"
      ) {
        console.log(`[CodePair DataChannel] Channel closed by peer (${detail})`);
      } else {
        console.warn(`[CodePair DataChannel Warning] ${detail}`);
      }
    };
  }

  private handleDataMessage(msg: CodePairMessage): void {
    switch (msg.type) {
      case "HELLO": {
        this.callbacks.onPeerConnected?.({
          peerId: msg.peerId,
          username: msg.username,
          color: msg.color,
        });
        // Wait for DOC_SYNC_REQ from newly joining initiator; only host proactively pushes if needed
        if (!this.isInitiator) {
          const currentDoc = this.callbacks.onDocSyncRequired?.();
          if (currentDoc && currentDoc.code) {
            this.sendData({
              type: "DOC_SYNC_RES",
              code: currentDoc.code,
              language: currentDoc.language,
              version: currentDoc.version,
            });
          }
        }
        break;
      }

      case "DOC_SYNC_REQ": {
        // Peer requested full document state
        const currentDoc = this.callbacks.onDocSyncRequired?.();
        if (currentDoc) {
          this.sendData({
            type: "DOC_SYNC_RES",
            code: currentDoc.code,
            language: currentDoc.language,
            version: currentDoc.version,
          });
        }
        break;
      }

      case "DOC_SYNC_RES": {
        this.callbacks.onRemoteLanguageChange?.(msg.language);
        this.callbacks.onRemoteCodeChange?.(msg.code, msg.version);
        break;
      }

      case "CODE_CHANGE": {
        this.callbacks.onRemoteCodeChange?.(msg.code, msg.version);
        break;
      }

      case "CURSOR_MOVE": {
        this.callbacks.onRemoteCursor?.(msg.cursor);
        break;
      }

      case "LANG_CHANGE": {
        this.callbacks.onRemoteLanguageChange?.(msg.language);
        break;
      }
    }
  }

  private handlePeerDisconnected(): void {
    if (this.dataChannel) {
      this.dataChannel.onopen = null;
      this.dataChannel.onclose = null;
      this.dataChannel.onmessage = null;
      this.dataChannel.onerror = null;
      try {
        this.dataChannel.close();
      } catch {}
      this.dataChannel = null;
    }
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.oniceconnectionstatechange = null;
      this.pc.onconnectionstatechange = null;
      this.pc.ondatachannel = null;
      try {
        this.pc.close();
      } catch {}
      this.pc = null;
    }
    this.candidateQueue = [];
    this.remotePeerId = null;
    if (!this.isManualLeave) {
      this.setStatus(this.ws && this.ws.readyState === WebSocket.OPEN ? "in_room" : "reconnecting");
    }
    this.callbacks.onPeerDisconnected?.();
  }

  public sendData(msg: CodePairMessage): void {
    if (this.dataChannel && this.dataChannel.readyState === "open") {
      try {
        this.dataChannel.send(JSON.stringify(msg));
      } catch (err) {
        console.error("[CodePair Send Error]", err);
      }
    }
  }

  public broadcastCodeChange(code: string, version: number): void {
    this.sendData({
      type: "CODE_CHANGE",
      code,
      version,
    });
  }

  public broadcastCursor(cursor: RemoteCursorState): void {
    this.sendData({
      type: "CURSOR_MOVE",
      cursor,
    });
  }

  public broadcastLanguageChange(language: string): void {
    this.sendData({
      type: "LANG_CHANGE",
      language,
    });
  }

  public leaveRoom(): void {
    this.isManualLeave = true;
    this.cleanupNetworkListeners?.();
    this.cleanupNetworkListeners = undefined;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopHeartbeat();
    if (this.dataChannel) {
      try {
        this.dataChannel.close();
      } catch {}
      this.dataChannel = null;
    }
    if (this.pc) {
      try {
        this.pc.close();
      } catch {}
      this.pc = null;
    }
    if (this.ws) {
      try {
        this.sendSignaling({ type: "leave" });
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    this.remotePeerId = null;
    this.setStatus("disconnected");
  }
}
