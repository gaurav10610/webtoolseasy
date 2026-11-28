import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { P2PPersistence } from "@/lib/p2p/p2pState";
import { CodePairClient } from "@/lib/codepair/codePairClient";
import { DropStreamClient } from "@/lib/dropstream/dropstreamClient";
import { BeamClient } from "@/lib/beamsuite/beamClient";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("P2P State Persistence & Cross-Reload Integrity", () => {
  beforeEach(() => {
    const local = createMemoryStorage();
    const session = createMemoryStorage();
    vi.stubGlobal("window", {
      localStorage: local,
      sessionStorage: session,
      location: { href: "https://webtoolseasy.com/drop" },
      history: { replaceState: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("normalizes room codes safely and generates valid stable per-tab peer IDs", () => {
    expect(P2PPersistence.normalizeRoomCode("  abc-123! ")).toBe("ABC-123");
    expect(P2PPersistence.normalizeRoomCode("cp-9z8-x7y ")).toBe("CP-9Z8-X7Y");
    expect(P2PPersistence.normalizeRoomCode("---")).toBe("");
    expect(P2PPersistence.normalizeRoomCode(" !@# ")).toBe("");

    const id1 = P2PPersistence.getOrCreateTabPeerId("drop");
    const id2 = P2PPersistence.getOrCreateTabPeerId("drop");
    const beamId = P2PPersistence.getOrCreateTabPeerId("beam");

    expect(id1).toBe(id2);
    expect(id1.startsWith("drop_")).toBe(true);
    expect(beamId.startsWith("beam_")).toBe(true);
    expect(id1).not.toBe(beamId);
  });

  it("persists sessions across reloads and clears cleanly on manual leave", () => {
    P2PPersistence.saveSession("beam", {
      roomId: "xyz-789",
      metadata: { role: "sender", captureSource: "screen", quality: "720p60" },
    });

    const loaded = P2PPersistence.loadSession("beam");
    expect(loaded).not.toBeNull();
    expect(loaded!.roomId).toBe("XYZ-789");
    expect(loaded!.metadata?.captureSource).toBe("screen");
    expect(loaded!.metadata?.quality).toBe("720p60");

    P2PPersistence.clearSession("beam");
    expect(P2PPersistence.loadSession("beam")).toBeNull();
  });

  it("expires stale persisted generic state beyond maxAgeMs", () => {
    P2PPersistence.saveState("codepair_code", "console.log(1);");
    expect(P2PPersistence.loadState<string>("codepair_code", 60_000)).toBe("console.log(1);");

    const originalNow = Date.now;
    Date.now = () => originalNow() + 120_000;
    try {
      expect(P2PPersistence.loadState<string>("codepair_code", 60_000)).toBeNull();
    } finally {
      Date.now = originalNow;
    }
  });
});

describe("P2P Client Protocol Safety & Corner Cases", () => {
  it("keeps newly joined CodePair initiator from overwriting host document on HELLO", () => {
    const sentMessages: Array<Record<string, unknown>> = [];
    const onDocSyncRequired = vi.fn(() => ({
      code: "// starter template",
      language: "javascript",
      version: 1,
    }));

    const joiner = new CodePairClient("Joiner", "#3b82f6", {
      onDocSyncRequired,
    });

    // Simulate initiator state after opening DataChannel to existing host
    const internal = joiner as unknown as {
      isInitiator: boolean;
      dataChannel: { readyState: string; send: (msg: string) => void } | null;
      handleDataMessage: (msg: Record<string, unknown>) => void;
    };
    internal.isInitiator = true;
    internal.dataChannel = {
      readyState: "open",
      send: (raw: string) => sentMessages.push(JSON.parse(raw)),
    };

    // Host sends HELLO — joiner MUST NOT push DOC_SYNC_RES back and overwrite host's code
    internal.handleDataMessage({
      type: "HELLO",
      peerId: "host_peer",
      username: "HostDev",
      color: "#10b981",
    });

    expect(sentMessages.some((m) => m.type === "DOC_SYNC_RES")).toBe(false);

    // Conversely, when host (!isInitiator) receives DOC_SYNC_REQ, it replies with DOC_SYNC_RES
    internal.isInitiator = false;
    internal.handleDataMessage({ type: "DOC_SYNC_REQ" });
    expect(sentMessages.some((m) => m.type === "DOC_SYNC_RES")).toBe(true);
  });

  it("exposes live diagnostics and validates empty room codes cleanly across all P2P clients", async () => {
    const dropErrors: string[] = [];
    const drop = new DropStreamClient({ onError: (e) => dropErrors.push(e) });
    await drop.joinRoom("   ");
    expect(dropErrors.length).toBe(1);
    expect(drop.getDiagnostics().wsState).toBe("CLOSED");

    const beamErrors: string[] = [];
    const beam = new BeamClient("receiver", { onError: (e) => beamErrors.push(e) });
    await beam.joinRoom("---");
    expect(beamErrors.length).toBe(1);
    expect(beam.getDiagnostics().wsState).toBe("CLOSED");

    const cpErrors: string[] = [];
    const cp = new CodePairClient(undefined, undefined, { onError: (e) => cpErrors.push(e) });
    await cp.joinRoom(" ");
    expect(cpErrors.length).toBe(1);
    expect(cp.getDiagnostics().rtcState).toBe("none");
  });
});
