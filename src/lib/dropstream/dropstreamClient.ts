import { ConnectionStatus, FileItem, PeerInfo, SignalingMessage, DataChannelMessage } from "./types";
import { P2PPersistence } from "@/lib/p2p/p2pState";

const CHUNK_SIZE = 64 * 1024; // 64 KB
const MAX_BUFFERED_AMOUNT = 4 * 1024 * 1024; // 4 MB threshold for backpressure
const BUFFER_LOW_THRESHOLD = 512 * 1024; // 512 KB threshold to resume sending

const DEFAULT_SIGNALING_URL =
  process.env.NEXT_PUBLIC_SIGNALING_URL || "wss://webtoolseasy-signaling.gaurav10610.workers.dev";

const OPFS_STREAM_THRESHOLD_BYTES = 25 * 1024 * 1024; // 25 MB: spill chunks straight to OPFS disk instead of RAM

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ];
  const turnUrl = process.env.NEXT_PUBLIC_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: process.env.NEXT_PUBLIC_TURN_USERNAME,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
    });
  }
  return servers;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: buildIceServers(),
};

export interface DropStreamCallbacks {
  onStatusChange?: (status: ConnectionStatus) => void;
  onRoomJoined?: (roomId: string, peerId: string) => void;
  onPeerConnected?: (peer: PeerInfo) => void;
  onPeerDisconnected?: (peerId: string) => void;
  onFileQueueUpdated?: (files: FileItem[]) => void;
  onChatMessage?: (message: { from: string; text: string; timestamp: number }) => void;
  onError?: (error: string) => void;
}

export class DropStreamClient {
  private ws: WebSocket | null = null;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;

  public roomId: string = "";
  public peerId: string = "";
  public remotePeer: PeerInfo | null = null;
  public status: ConnectionStatus = "disconnected";

  private files: Map<string, FileItem> = new Map();
  private callbacks: DropStreamCallbacks = {};
  private pingInterval: number | null = null;
  private candidateQueue: RTCIceCandidateInit[] = [];
  private isSettingRemoteDescription: boolean = false;
  private reconnectAttempts: number = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isManualLeave: boolean = false;
  private createdObjectUrls: Set<string> = new Set();
  private outgoingQueue: FileItem[] = [];
  private isSendingQueue: boolean = false;
  private lastError: string = "";
  private cleanupNetworkListeners?: () => void;

  // Receiving state
  private currentIncomingFile: FileItem | null = null;
  private incomingChunks: ArrayBuffer[] = [];
  private incomingOpfsFileName: string | null = null;
  private incomingOpfsHandle: FileSystemFileHandle | null = null;
  private incomingOpfsWriter: FileSystemWritableFileStream | null = null;
  private incomingWriteChain: Promise<void> = Promise.resolve();
  private opfsFilesByDownloadUrl: Map<string, string> = new Map();
  private incomingTotalChunks: number = 0;
  private incomingChunkCount: number = 0;
  private lastSpeedCalculationTime: number = 0;
  private bytesTransferredSinceLastCheck: number = 0;

  constructor(callbacks?: DropStreamCallbacks) {
    if (callbacks) {
      this.callbacks = callbacks;
    }
    this.attachNetworkListeners();
  }

  private attachNetworkListeners(): void {
    if (typeof window === "undefined" || this.cleanupNetworkListeners) return;
    const onOffline = () => {
      if (!this.isManualLeave && this.roomId) {
        this.lastError = "Network offline — waiting for connectivity to resume.";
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
          void this.joinRoom(this.roomId, this.peerId || undefined);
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

  public setCallbacks(callbacks: DropStreamCallbacks): void {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  private setStatus(newStatus: ConnectionStatus): void {
    this.status = newStatus;
    this.callbacks.onStatusChange?.(newStatus);
  }

  private notifyQueueUpdate(): void {
    this.callbacks.onFileQueueUpdated?.(Array.from(this.files.values()));
  }

  // Connect to Signaling Room
  public async joinRoom(roomId: string, customPeerId?: string): Promise<void> {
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

    const stablePeerId =
      customPeerId || this.peerId || P2PPersistence.getOrCreateTabPeerId("drop");
    this.peerId = stablePeerId;
    this.setStatus("connecting_signaling");

    const deviceMetadata = this.getDeviceMetadata();
    const wsUrl = `${DEFAULT_SIGNALING_URL}/room/${encodeURIComponent(this.roomId)}?peerId=${encodeURIComponent(stablePeerId)}`;

    try {
      this.ws = new WebSocket(wsUrl);
    } catch (err) {
      this.lastError = `Failed to connect to signaling server: ${err}`;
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
        metadata: deviceMetadata as unknown as Record<string, unknown>,
      });
      this.startHeartbeat();
    };

    this.ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data) as SignalingMessage;
        await this.handleSignalingMessage(msg);
      } catch (e) {
        console.error("Signaling message error", e);
      }
    };

    this.ws.onerror = () => {
      if (!this.isManualLeave) {
        this.lastError = "Signaling connection interrupted — attempting reconnect.";
        if (!(this.dc && this.dc.readyState === "open")) {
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
      if (this.dc && this.dc.readyState === "open") {
        console.warn("[DropStream] Signaling WS disconnected while P2P DataChannel is active. Attempting background reconnect...");
      } else {
        this.setStatus("reconnecting");
      }
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (this.isManualLeave || !this.roomId) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      this.lastError = "Network is offline — reconnection will resume automatically once online.";
      this.callbacks.onError?.(this.lastError);
      if (!(this.dc && this.dc.readyState === "open")) {
        this.setStatus("reconnecting");
      }
      return;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.reconnectAttempts >= 8) {
      console.warn("[DropStream] Max reconnect attempts reached.");
      this.lastError = "Could not reach signaling server after multiple attempts. Click Reconnect to retry.";
      this.callbacks.onError?.(this.lastError);
      this.setStatus("error");
      return;
    }
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 8000);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      if (!this.isManualLeave && this.roomId) {
        console.log(`[DropStream] Reconnecting to room ${this.roomId} (attempt ${this.reconnectAttempts})...`);
        void this.joinRoom(this.roomId, this.peerId || undefined);
      }
    }, delay);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingInterval = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: "ping" }));
      }
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private sendSignaling(msg: SignalingMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private async handleSignalingMessage(msg: SignalingMessage): Promise<void> {
    switch (msg.type) {
      case "welcome":
        this.peerId = msg.peerId || this.peerId;
        if (!(this.dc && this.dc.readyState === "open")) {
          this.setStatus("in_room");
        }
        this.callbacks.onRoomJoined?.(this.roomId, this.peerId);

        // If another peer is already in this room, initiate connection as caller
        if (msg.peers && msg.peers.length > 0) {
          const peer = msg.peers[0];
          const alreadyConnectedSamePeer =
            this.remotePeer?.peerId === peer.peerId &&
            this.dc &&
            this.dc.readyState === "open";
          this.remotePeer = {
            peerId: peer.peerId,
            ...(peer.metadata || {}),
          };
          this.callbacks.onPeerConnected?.(this.remotePeer);
          if (!alreadyConnectedSamePeer) {
            await this.initiatePeerConnection(peer.peerId, true);
          }
        }
        break;

      case "peer_joined":
        if (msg.peerId && msg.peerId !== this.peerId) {
          // If replacing a stale peer connection without a prior peer_left, clean it up cleanly
          if (this.remotePeer && this.remotePeer.peerId !== msg.peerId) {
            this.markActiveTransfersInterrupted("Previous peer session ended.");
            this.cleanupPeerConnection();
          }
          this.remotePeer = {
            peerId: msg.peerId,
            ...(msg.metadata || {}),
          };
          this.callbacks.onPeerConnected?.(this.remotePeer);
        }
        break;

      case "peer_updated":
        if (this.remotePeer && msg.peerId === this.remotePeer.peerId) {
          this.remotePeer = {
            ...this.remotePeer,
            ...(msg.metadata || {}),
          };
          this.callbacks.onPeerConnected?.(this.remotePeer);
        }
        break;

      case "peer_left":
        if (this.remotePeer && msg.peerId === this.remotePeer.peerId) {
          this.markActiveTransfersInterrupted("Peer left the room.");
          this.callbacks.onPeerDisconnected?.(msg.peerId);
          this.remotePeer = null;
          this.cleanupPeerConnection();
          this.setStatus("in_room");
        }
        break;

      case "signal":
        if (msg.fromPeerId && msg.data) {
          await this.handleWebRTCSignal(msg.fromPeerId, msg.data);
        }
        break;
    }
  }

  private markActiveTransfersInterrupted(reason: string): void {
    let changed = false;
    for (const item of this.files.values()) {
      if (item.status === "transferring" || item.status === "pending") {
        item.status = "error";
        item.error = reason;
        item.speedBytesPerSec = 0;
        item.etaSeconds = 0;
        changed = true;
      }
    }
    this.outgoingQueue = [];
    if (this.currentIncomingFile) {
      void this.abortIncomingOpfsWriter();
      this.currentIncomingFile = null;
      this.incomingChunks = [];
      changed = true;
    }
    if (changed) {
      this.notifyQueueUpdate();
    }
  }

  // Setup RTCPeerConnection
  private async initiatePeerConnection(targetPeerId: string, isInitiator: boolean): Promise<void> {
    this.setStatus("connecting_peer");
    this.cleanupPeerConnection();
    this.isSettingRemoteDescription = false;

    this.pc = new RTCPeerConnection(RTC_CONFIG);

    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignaling({
          type: "signal",
          targetPeerId,
          data: { candidate: event.candidate },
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
        console.warn("[DropStream WebRTC] ICE connection failed, attempting ICE restart...");
        try {
          this.pc.restartIce();
        } catch {}
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (!this.pc) return;
      const state = this.pc.connectionState;
      if (state === "connected") {
        if (this.dc?.readyState === "open") {
          this.setStatus("connected");
        }
      } else if (state === "disconnected") {
        if (this.status === "connected" || this.status === "connecting_peer") {
          this.setStatus("reconnecting");
          try {
            this.pc.restartIce();
          } catch {}
        }
      } else if (state === "failed" || state === "closed") {
        this.markActiveTransfersInterrupted("Direct peer connection dropped.");
        if (!this.isManualLeave) {
          this.setStatus("in_room");
        }
      }
    };

    if (isInitiator) {
      // Create DataChannel with backpressure support
      this.dc = this.pc.createDataChannel("dropstream-data", { ordered: true });
      this.setupDataChannel(this.dc);

      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      this.sendSignaling({
        type: "signal",
        targetPeerId,
        data: { sdp: this.pc.localDescription },
      });
    } else {
      this.pc.ondatachannel = (event) => {
        this.dc = event.channel;
        this.setupDataChannel(this.dc);
      };
    }
  }

  private async handleWebRTCSignal(fromPeerId: string, data: unknown): Promise<void> {
    const signalData = data as { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };

    if (signalData.sdp) {
      if (signalData.sdp.type === "offer") {
        await this.initiatePeerConnection(fromPeerId, false);
        if (!this.pc) return;
        this.isSettingRemoteDescription = true;
        try {
          await this.pc.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
        } finally {
          this.isSettingRemoteDescription = false;
        }
        await this.drainCandidateQueue();

        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        this.sendSignaling({
          type: "signal",
          targetPeerId: fromPeerId,
          data: { sdp: this.pc.localDescription },
        });
      } else if (signalData.sdp.type === "answer") {
        if (this.pc) {
          this.isSettingRemoteDescription = true;
          try {
            await this.pc.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
          } finally {
            this.isSettingRemoteDescription = false;
          }
          await this.drainCandidateQueue();
        }
      }
    } else if (signalData.candidate) {
      if (this.pc && this.pc.remoteDescription && !this.isSettingRemoteDescription) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
        } catch (e) {
          console.warn("Failed to add ICE candidate", e);
        }
      } else {
        this.candidateQueue.push(signalData.candidate);
      }
    }
  }

  private async drainCandidateQueue(): Promise<void> {
    if (!this.pc) return;
    while (this.candidateQueue.length > 0) {
      const cand = this.candidateQueue.shift();
      if (cand) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch (e) {
          console.warn("Failed to add queued candidate", e);
        }
      }
    }
  }

  private setupDataChannel(channel: RTCDataChannel): void {
    channel.binaryType = "arraybuffer";
    channel.bufferedAmountLowThreshold = BUFFER_LOW_THRESHOLD;

    channel.onopen = () => {
      this.setStatus("connected");
    };

    channel.onclose = () => {
      console.log("[DropStream DataChannel] Channel closed.");
      this.markActiveTransfersInterrupted("Transfer channel closed before finishing.");
      if (this.remotePeer) {
        this.callbacks.onPeerDisconnected?.(this.remotePeer.peerId);
        this.remotePeer = null;
      }
      this.cleanupPeerConnection();
      if (!this.isManualLeave && this.roomId) {
        this.setStatus(this.ws?.readyState === WebSocket.OPEN ? "in_room" : "reconnecting");
      }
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
        console.log(`[DropStream DataChannel] Peer closed transport (${detail})`);
      } else {
        console.warn(`[DropStream DataChannel Warning] ${detail}`);
      }
    };

    channel.onmessage = (event) => {
      if (typeof event.data === "string") {
        try {
          const msg = JSON.parse(event.data) as DataChannelMessage;
          this.handleDataChannelMessage(msg);
        } catch {
          // Plain text message
        }
      } else if (event.data instanceof ArrayBuffer) {
        this.handleIncomingChunk(event.data);
      }
    };
  }

  private handleDataChannelMessage(msg: DataChannelMessage): void {
    switch (msg.type) {
      case "chat":
        if (msg.text) {
          this.callbacks.onChatMessage?.({
            from: this.remotePeer?.deviceName || "Peer",
            text: msg.text,
            timestamp: Date.now(),
          });
        }
        break;

      case "file_meta":
        if (msg.fileId && msg.name && msg.size !== undefined) {
          const item: FileItem = {
            id: msg.fileId,
            name: msg.name,
            size: msg.size,
            type: msg.mimeType || "application/octet-stream",
            status: "transferring",
            direction: "incoming",
            bytesTransferred: 0,
            progress: 0,
            speedBytesPerSec: 0,
            etaSeconds: 0,
          };
          this.files.set(msg.fileId, item);
          this.currentIncomingFile = item;
          this.incomingChunks = [];
          this.incomingOpfsFileName = null;
          this.incomingOpfsHandle = null;
          this.incomingOpfsWriter = null;
          this.incomingWriteChain = Promise.resolve();
          this.incomingTotalChunks = msg.totalChunks || Math.ceil(msg.size / CHUNK_SIZE);
          this.incomingChunkCount = 0;
          this.lastSpeedCalculationTime = Date.now();
          this.bytesTransferredSinceLastCheck = 0;

          if (msg.size >= OPFS_STREAM_THRESHOLD_BYTES) {
            void this.initOpfsWriterForIncoming(msg.fileId);
          }

          this.notifyQueueUpdate();
        }
        break;

      case "file_complete":
        if (this.currentIncomingFile && this.currentIncomingFile.id === msg.fileId) {
          void this.finalizeIncomingFile(this.currentIncomingFile);
        }
        break;

      case "file_cancel":
        if (msg.fileId && this.files.has(msg.fileId)) {
          const f = this.files.get(msg.fileId)!;
          f.status = "cancelled";
          this.notifyQueueUpdate();
          if (this.currentIncomingFile?.id === msg.fileId) {
            void this.abortIncomingOpfsWriter();
            this.currentIncomingFile = null;
            this.incomingChunks = [];
          }
        }
        break;
    }
  }

  private async initOpfsWriterForIncoming(fileId: string): Promise<void> {
    this.incomingWriteChain = this.incomingWriteChain.then(async () => {
      try {
        if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
          return;
        }
        const root = await navigator.storage.getDirectory();
        const opfsName = `dropstream-${fileId}.bin`;
        const handle = await root.getFileHandle(opfsName, { create: true });
        if (typeof handle.createWritable !== "function") {
          return;
        }
        const writer = await handle.createWritable();
        this.incomingOpfsFileName = opfsName;
        this.incomingOpfsHandle = handle;
        this.incomingOpfsWriter = writer;
        // Flush any chunks that arrived while OPFS was opening
        if (this.incomingChunks.length > 0) {
          const buffered = this.incomingChunks.splice(0, this.incomingChunks.length);
          for (const buf of buffered) {
            await writer.write(buf);
          }
        }
      } catch {
        // Fallback smoothly to in-memory chunk buffering
        this.incomingOpfsWriter = null;
        this.incomingOpfsHandle = null;
        this.incomingOpfsFileName = null;
      }
    });
  }

  private async abortIncomingOpfsWriter(): Promise<void> {
    const fileName = this.incomingOpfsFileName;
    const writer = this.incomingOpfsWriter;
    this.incomingOpfsWriter = null;
    this.incomingOpfsHandle = null;
    this.incomingOpfsFileName = null;
    if (writer) {
      try {
        await writer.abort();
      } catch {}
    }
    if (fileName && navigator.storage?.getDirectory) {
      try {
        const root = await navigator.storage.getDirectory();
        await root.removeEntry(fileName);
      } catch {}
    }
  }

  private async finalizeIncomingFile(item: FileItem): Promise<void> {
    await this.incomingWriteChain;

    let blob: Blob;
    if (this.incomingOpfsWriter && this.incomingOpfsHandle && this.incomingOpfsFileName) {
      try {
        await this.incomingOpfsWriter.close();
        const diskFile = await this.incomingOpfsHandle.getFile();
        blob = diskFile;
      } catch {
        blob = new Blob(this.incomingChunks, { type: item.type });
      }
    } else {
      blob = new Blob(this.incomingChunks, { type: item.type });
    }

    const downloadUrl = URL.createObjectURL(blob);
    this.createdObjectUrls.add(downloadUrl);
    if (this.incomingOpfsFileName) {
      this.opfsFilesByDownloadUrl.set(downloadUrl, this.incomingOpfsFileName);
    }

    item.status = "completed";
    item.progress = 100;
    item.downloadUrl = downloadUrl;
    item.bytesTransferred = item.size;
    item.speedBytesPerSec = 0;
    item.etaSeconds = 0;
    this.notifyQueueUpdate();

    this.triggerDownload(downloadUrl, item.name);

    this.currentIncomingFile = null;
    this.incomingChunks.length = 0;
    this.incomingChunks = [];
    this.incomingOpfsWriter = null;
    this.incomingOpfsHandle = null;
    this.incomingOpfsFileName = null;
  }

  private handleIncomingChunk(chunk: ArrayBuffer): void {
    if (!this.currentIncomingFile) return;

    if (this.incomingOpfsWriter) {
      const writer = this.incomingOpfsWriter;
      this.incomingWriteChain = this.incomingWriteChain.then(async () => {
        try {
          await writer.write(chunk);
        } catch {
          this.incomingChunks.push(chunk);
        }
      });
    } else {
      this.incomingChunks.push(chunk);
    }
    this.incomingChunkCount++;
    this.currentIncomingFile.bytesTransferred += chunk.byteLength;
    this.bytesTransferredSinceLastCheck += chunk.byteLength;

    const progress =
      this.currentIncomingFile.size === 0
        ? 100
        : Math.min(
            100,
            Math.round((this.currentIncomingFile.bytesTransferred / this.currentIncomingFile.size) * 100)
          );
    this.currentIncomingFile.progress = progress;

    // Calculate speed and ETA every 500ms
    const now = Date.now();
    const elapsed = (now - this.lastSpeedCalculationTime) / 1000;
    if (elapsed >= 0.5) {
      const speed = Math.round(this.bytesTransferredSinceLastCheck / elapsed);
      this.currentIncomingFile.speedBytesPerSec = speed;
      const remainingBytes = this.currentIncomingFile.size - this.currentIncomingFile.bytesTransferred;
      this.currentIncomingFile.etaSeconds = speed > 0 ? Math.round(remainingBytes / speed) : 0;
      this.lastSpeedCalculationTime = now;
      this.bytesTransferredSinceLastCheck = 0;
      this.notifyQueueUpdate();
    }
  }

  // Trigger browser file download
  private triggerDownload(url: string, filename: string): void {
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      console.error("Auto-download failed", e);
    }
  }

  // Enqueue a File for sequential DataChannel streaming (prevents overlapping chunk corruption)
  public async sendFile(file: File): Promise<void> {
    if (!this.dc || this.dc.readyState !== "open") {
      this.callbacks.onError?.("No active peer connection to send file.");
      return;
    }

    const fileId = crypto.randomUUID();
    const item: FileItem = {
      id: fileId,
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      lastModified: file.lastModified,
      file,
      status: "pending",
      direction: "outgoing",
      bytesTransferred: 0,
      progress: 0,
      speedBytesPerSec: 0,
      etaSeconds: 0,
    };

    this.files.set(fileId, item);
    this.outgoingQueue.push(item);
    this.notifyQueueUpdate();

    await this.processOutgoingQueue();
  }

  public cancelTransfer(fileId: string): void {
    const item = this.files.get(fileId);
    if (!item) return;
    if (item.status === "completed" || item.status === "cancelled" || item.status === "error") {
      return;
    }

    item.status = "cancelled";
    item.speedBytesPerSec = 0;
    item.etaSeconds = 0;
    this.outgoingQueue = this.outgoingQueue.filter((q) => q.id !== fileId);

    if (this.currentIncomingFile?.id === fileId) {
      void this.abortIncomingOpfsWriter();
      this.currentIncomingFile = null;
      this.incomingChunks = [];
    }

    if (this.dc?.readyState === "open") {
      try {
        this.dc.send(JSON.stringify({ type: "file_cancel", fileId }));
      } catch {}
    }

    this.notifyQueueUpdate();
  }

  private waitForBufferDrainOrAbort(item: FileItem): Promise<void> {
    return new Promise<void>((resolve) => {
      const dc = this.dc;
      if (!dc || dc.readyState !== "open" || dc.bufferedAmount <= MAX_BUFFERED_AMOUNT) {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearInterval(pollTimer);
        dc.removeEventListener("bufferedamountlow", done);
        dc.removeEventListener("close", done);
        dc.removeEventListener("error", done);
        resolve();
      };
      dc.addEventListener("bufferedamountlow", done);
      dc.addEventListener("close", done);
      dc.addEventListener("error", done);
      // Poll briefly to catch cancellation or dead channels immediately
      const pollTimer = setInterval(() => {
        if (
          item.status === "cancelled" ||
          item.status === "error" ||
          !this.dc ||
          this.dc.readyState !== "open" ||
          this.dc.bufferedAmount <= MAX_BUFFERED_AMOUNT
        ) {
          done();
        }
      }, 150);
    });
  }

  private async processOutgoingQueue(): Promise<void> {
    if (this.isSendingQueue) return;
    this.isSendingQueue = true;

    try {
      while (this.outgoingQueue.length > 0) {
        const item = this.outgoingQueue.shift()!;
        if (item.status === "cancelled" || !item.file) continue;
        if (!this.dc || this.dc.readyState !== "open") {
          item.status = "error";
          item.error = "Peer connection closed before transfer could start.";
          this.notifyQueueUpdate();
          continue;
        }
        await this.transmitSingleFile(item, item.file);
      }
    } finally {
      this.isSendingQueue = false;
    }
  }

  private isTransferStopped(item: FileItem): boolean {
    return item.status === "cancelled" || item.status === "error";
  }

  private async transmitSingleFile(item: FileItem, file: File): Promise<void> {
    if (!this.dc || this.dc.readyState !== "open") return;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    item.status = "transferring";
    this.notifyQueueUpdate();

    try {
      this.dc.send(
        JSON.stringify({
          type: "file_meta",
          fileId: item.id,
          name: file.name,
          size: file.size,
          mimeType: item.type,
          totalChunks,
        })
      );
    } catch (err) {
      item.status = "error";
      item.error = `Send failed: ${err}`;
      this.notifyQueueUpdate();
      return;
    }

    let offset = 0;
    let lastTime = Date.now();
    let bytesSinceLast = 0;

    while (offset < file.size) {
      if (this.isTransferStopped(item)) {
        if (this.dc?.readyState === "open") {
          try {
            this.dc.send(JSON.stringify({ type: "file_cancel", fileId: item.id }));
          } catch {}
        }
        return;
      }

      if (!this.dc || this.dc.readyState !== "open") {
        item.status = "error";
        item.error = "Peer disconnected mid-transfer.";
        item.speedBytesPerSec = 0;
        item.etaSeconds = 0;
        this.notifyQueueUpdate();
        return;
      }

      if (this.dc.bufferedAmount > MAX_BUFFERED_AMOUNT) {
        await this.waitForBufferDrainOrAbort(item);
        if (this.isTransferStopped(item)) return;
        if (!this.dc || this.dc.readyState !== "open") {
          item.status = "error";
          item.error = "Peer disconnected mid-transfer.";
          this.notifyQueueUpdate();
          return;
        }
      }

      const slice = file.slice(offset, offset + CHUNK_SIZE);
      const buffer = await slice.arrayBuffer();

      try {
        this.dc.send(buffer);
      } catch (err) {
        item.status = "error";
        item.error = `Send error: ${err}`;
        this.notifyQueueUpdate();
        return;
      }

      offset += buffer.byteLength;
      item.bytesTransferred = offset;
      item.progress =
        file.size === 0 ? 100 : Math.min(100, Math.round((offset / file.size) * 100));
      bytesSinceLast += buffer.byteLength;

      const now = Date.now();
      const elapsed = (now - lastTime) / 1000;
      if (elapsed >= 0.5) {
        const speed = Math.round(bytesSinceLast / elapsed);
        item.speedBytesPerSec = speed;
        const remaining = file.size - offset;
        item.etaSeconds = speed > 0 ? Math.round(remaining / speed) : 0;
        lastTime = now;
        bytesSinceLast = 0;
        this.notifyQueueUpdate();
      }
    }

    if (this.isTransferStopped(item) || !this.dc || this.dc.readyState !== "open") {
      return;
    }

    try {
      this.dc.send(
        JSON.stringify({
          type: "file_complete",
          fileId: item.id,
        })
      );
    } catch {
      item.status = "error";
      item.error = "Failed to confirm file completion with peer.";
      this.notifyQueueUpdate();
      return;
    }

    item.status = "completed";
    item.progress = 100;
    item.speedBytesPerSec = 0;
    item.etaSeconds = 0;
    this.notifyQueueUpdate();
  }

  // Send text message (for notes, keys, or links)
  public sendChatMessage(text: string): void {
    if (this.dc?.readyState === "open" && text.trim()) {
      this.dc.send(
        JSON.stringify({
          type: "chat",
          text: text.trim(),
        })
      );
    }
  }

  private cleanupOpfsForUrl(url: string): void {
    const fileName = this.opfsFilesByDownloadUrl.get(url);
    if (!fileName) return;
    this.opfsFilesByDownloadUrl.delete(url);
    if (typeof navigator !== "undefined" && navigator.storage?.getDirectory) {
      void navigator.storage
        .getDirectory()
        .then((root) => root.removeEntry(fileName))
        .catch(() => {});
    }
  }

  public revokeAllObjectUrls(): void {
    for (const url of this.createdObjectUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {}
      this.cleanupOpfsForUrl(url);
    }
    this.createdObjectUrls.clear();
  }

  public clearCompletedFiles(): void {
    const remaining = new Map<string, FileItem>();
    for (const [id, item] of this.files.entries()) {
      if (item.status === "completed" || item.status === "cancelled" || item.status === "error") {
        if (item.downloadUrl && this.createdObjectUrls.has(item.downloadUrl)) {
          try {
            URL.revokeObjectURL(item.downloadUrl);
            this.createdObjectUrls.delete(item.downloadUrl);
          } catch {}
          this.cleanupOpfsForUrl(item.downloadUrl);
        }
      } else {
        remaining.set(id, item);
      }
    }
    this.files = remaining;
    this.notifyQueueUpdate();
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
    this.sendSignaling({ type: "leave" });
    this.outgoingQueue = [];
    void this.abortIncomingOpfsWriter();
    this.cleanupPeerConnection();
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    this.setStatus("disconnected");
    this.remotePeer = null;
    this.revokeAllObjectUrls();
    this.files.clear();
    this.incomingChunks.length = 0;
    this.incomingChunks = [];
    this.currentIncomingFile = null;
    this.notifyQueueUpdate();
  }

  private cleanupPeerConnection(): void {
    this.candidateQueue = [];
    if (this.dc) {
      this.dc.onopen = null;
      this.dc.onclose = null;
      this.dc.onerror = null;
      this.dc.onmessage = null;
      try {
        this.dc.close();
      } catch {}
      this.dc = null;
    }
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.onconnectionstatechange = null;
      this.pc.ondatachannel = null;
      try {
        this.pc.close();
      } catch {}
      this.pc = null;
    }
  }

  private getDeviceMetadata(): PeerInfo {
    if (typeof window === "undefined") {
      return { peerId: "server" };
    }
    const ua = navigator.userAgent;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
    let os = "Desktop";
    if (/Macintosh/i.test(ua)) os = "macOS";
    else if (/Windows/i.test(ua)) os = "Windows";
    else if (/Linux/i.test(ua)) os = "Linux";
    else if (/Android/i.test(ua)) os = "Android";
    else if (/iPhone|iPad/i.test(ua)) os = "iOS";

    let browser = "Browser";
    if (/Chrome/i.test(ua)) browser = "Chrome";
    else if (/Safari/i.test(ua)) browser = "Safari";
    else if (/Firefox/i.test(ua)) browser = "Firefox";
    else if (/Edge/i.test(ua)) browser = "Edge";

    return {
      peerId: this.peerId,
      deviceName: `${os} • ${browser}`,
      browser,
      os,
      isMobile,
    };
  }
}
