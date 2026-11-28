/**
 * Zero-Knowledge Client-Side Encrypted Share & `.wte` Envelope Engine.
 * Uses standard WebCrypto AES-256-GCM AEAD encryption. Keys live strictly
 * in the URL `#k=<base64url>` fragment and are never transmitted to any server.
 */

export const SIGNALING_AND_SHARE_ORIGIN =
  process.env.NEXT_PUBLIC_SIGNALING_HTTP_ORIGIN ||
  "https://webtoolseasy-signaling.gaurav10610.workers.dev";

export const ENVELOPE_MAGIC = "WTE1"; // 4-byte binary envelope header
export const DEFAULT_CHUNK_BYTES = 4 * 1024 * 1024; // 4 MB chunks

export interface ShareCapabilities {
  p2p: boolean;
  cloudR2: boolean;
  maxCloudMb: number;
}

export interface EncryptedMetadataHeader {
  name: string;
  mimeType: string;
  size: number;
  chunkSize: number;
  chunkCount: number;
  baseNonceB64: string;
  createdAt: string;
}

export interface CloudShareResult {
  shareId: string;
  shareUrl: string;
  keyString: string;
  expiresAt: string;
  burnAfterRead: boolean;
  sizeBytes: number;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function deriveChunkIv(baseNonce: Uint8Array, chunkIndex: number): Uint8Array<ArrayBuffer> {
  const iv = new Uint8Array(new ArrayBuffer(12));
  iv.set(baseNonce.subarray(0, 8), 0);
  const view = new DataView(iv.buffer);
  view.setUint32(8, chunkIndex >>> 0, false);
  return iv;
}

function buildAad(chunkIndex: number): Uint8Array<ArrayBuffer> {
  const aad = new Uint8Array(new ArrayBuffer(4));
  new DataView(aad.buffer).setUint32(0, chunkIndex >>> 0, false);
  return aad;
}

export async function generateShareCryptoKey(): Promise<{
  cryptoKey: CryptoKey;
  keyString: string;
}> {
  const raw = new Uint8Array(new ArrayBuffer(32));
  globalThis.crypto.getRandomValues(raw);
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return {
    cryptoKey,
    keyString: bytesToBase64Url(raw),
  };
}

export async function importShareCryptoKey(keyString: string): Promise<CryptoKey> {
  const decoded = base64UrlToBytes(keyString.trim());
  if (decoded.byteLength !== 32) {
    throw new Error("Invalid decryption key length in URL or key input.");
  }
  const exact = new Uint8Array(new ArrayBuffer(32));
  exact.set(decoded);
  return globalThis.crypto.subtle.importKey(
    "raw",
    exact,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/**
 * Encrypts any File or Blob into a compact binary `.wte` zero-knowledge package:
 * [WTE1 (4B)] + [headerLen (u32BE)] + [headerIv (12B)] + [encryptedHeader] +
 * repeated [cipherChunkLen (u32BE)] + [aesGcmCipherChunk]
 */
export async function encryptBlobToWtePackage(params: {
  blob: Blob;
  filename: string;
  mimeType: string;
  chunkSize?: number;
  onProgress?: (fraction: number) => void;
}): Promise<{
  packageBlob: Blob;
  keyString: string;
  header: EncryptedMetadataHeader;
}> {
  const { cryptoKey, keyString } = await generateShareCryptoKey();
  const chunkSize = params.chunkSize ?? DEFAULT_CHUNK_BYTES;
  const baseNonce = new Uint8Array(new ArrayBuffer(8));
  globalThis.crypto.getRandomValues(baseNonce);

  const chunkCount = Math.max(1, Math.ceil(params.blob.size / chunkSize));
  const header: EncryptedMetadataHeader = {
    name: params.filename,
    mimeType: params.mimeType || params.blob.type || "application/octet-stream",
    size: params.blob.size,
    chunkSize,
    chunkCount,
    baseNonceB64: bytesToBase64Url(baseNonce),
    createdAt: new Date().toISOString(),
  };

  const encoder = new TextEncoder();
  const headerBytes = encoder.encode(JSON.stringify(header));
  const headerIv = new Uint8Array(new ArrayBuffer(12));
  globalThis.crypto.getRandomValues(headerIv);

  const encryptedHeader = new Uint8Array(
    await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv: headerIv },
      cryptoKey,
      headerBytes,
    ),
  );

  const parts: ArrayBuffer[] = [];
  const prefix = new Uint8Array(new ArrayBuffer(8 + 12));
  prefix.set(encoder.encode(ENVELOPE_MAGIC), 0);
  new DataView(prefix.buffer).setUint32(4, encryptedHeader.byteLength, false);
  prefix.set(headerIv, 8);
  parts.push(prefix.buffer);
  parts.push(
    encryptedHeader.buffer.slice(
      encryptedHeader.byteOffset,
      encryptedHeader.byteOffset + encryptedHeader.byteLength,
    ),
  );

  for (let i = 0; i < chunkCount; i++) {
    const start = i * chunkSize;
    const end = Math.min(params.blob.size, start + chunkSize);
    const plainBuf = await params.blob.slice(start, end).arrayBuffer();
    const iv = deriveChunkIv(baseNonce, i);
    const cipherBuf = await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: buildAad(i) },
      cryptoKey,
      plainBuf,
    );

    const lenHeader = new ArrayBuffer(4);
    new DataView(lenHeader).setUint32(0, cipherBuf.byteLength, false);
    parts.push(lenHeader, cipherBuf);
    params.onProgress?.((i + 1) / chunkCount);
  }

  return {
    packageBlob: new Blob(parts, { type: "application/octet-stream" }),
    keyString,
    header,
  };
}

/**
 * Decrypts a `.wte` zero-knowledge binary package back into the original File/Blob.
 */
export async function decryptWtePackage(params: {
  packageBlob: Blob;
  keyString: string;
  onProgress?: (fraction: number) => void;
}): Promise<{
  blob: Blob;
  header: EncryptedMetadataHeader;
}> {
  const cryptoKey = await importShareCryptoKey(params.keyString);

  if (params.packageBlob.size < 20) {
    throw new Error("Encrypted package is truncated or malformed.");
  }

  const magicBuf = await params.packageBlob.slice(0, 20).arrayBuffer();
  const magicStr = new TextDecoder().decode(new Uint8Array(magicBuf, 0, 4));
  if (magicStr !== ENVELOPE_MAGIC) {
    throw new Error("Unsupported or corrupted WebToolsEasy encrypted package.");
  }

  const encryptedHeaderLen = new DataView(magicBuf).getUint32(4, false);
  const headerIv = new Uint8Array(new ArrayBuffer(12));
  headerIv.set(new Uint8Array(magicBuf, 8, 12));

  let cursor = 20;
  const encHeaderBuf = await params.packageBlob
    .slice(cursor, cursor + encryptedHeaderLen)
    .arrayBuffer();
  cursor += encryptedHeaderLen;

  let header: EncryptedMetadataHeader;
  try {
    const plainHeaderBuf = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: headerIv },
      cryptoKey,
      encHeaderBuf,
    );
    header = JSON.parse(new TextDecoder().decode(plainHeaderBuf)) as EncryptedMetadataHeader;
  } catch {
    throw new Error("Wrong decryption key or tampered header.");
  }

  const baseNonce = base64UrlToBytes(header.baseNonceB64);
  const decryptedChunks: ArrayBuffer[] = [];

  for (let i = 0; i < header.chunkCount; i++) {
    const lenBuf = await params.packageBlob.slice(cursor, cursor + 4).arrayBuffer();
    if (lenBuf.byteLength < 4) {
      throw new Error(`Truncated chunk ${i} in encrypted package.`);
    }
    const cipherLen = new DataView(lenBuf).getUint32(0, false);
    cursor += 4;

    const cipherBuf = await params.packageBlob
      .slice(cursor, cursor + cipherLen)
      .arrayBuffer();
    cursor += cipherLen;

    const iv = deriveChunkIv(baseNonce, i);
    const plainChunk = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: buildAad(i) },
      cryptoKey,
      cipherBuf,
    );
    decryptedChunks.push(plainChunk);
    params.onProgress?.((i + 1) / header.chunkCount);
  }

  return {
    blob: new Blob(decryptedChunks, {
      type: header.mimeType || "application/octet-stream",
    }),
    header,
  };
}

export async function fetchShareCapabilities(): Promise<ShareCapabilities> {
  try {
    const res = await fetch(`${SIGNALING_AND_SHARE_ORIGIN}/capabilities`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return { p2p: true, cloudR2: false, maxCloudMb: 0 };
    }
    return (await res.json()) as ShareCapabilities;
  } catch {
    return { p2p: true, cloudR2: false, maxCloudMb: 0 };
  }
}

export async function uploadEncryptedShareToCloud(params: {
  blob: Blob;
  filename: string;
  mimeType: string;
  ttlHours: 1 | 24 | 72;
  burnAfterRead: boolean;
  onProgress?: (fraction: number, message: string) => void;
}): Promise<CloudShareResult> {
  params.onProgress?.(0.15, "Encrypting zero-knowledge package locally...");
  const { packageBlob, keyString, header } = await encryptBlobToWtePackage({
    blob: params.blob,
    filename: params.filename,
    mimeType: params.mimeType,
    onProgress: (f) =>
      params.onProgress?.(0.15 + f * 0.35, "Encrypting with AES-256-GCM..."),
  });

  params.onProgress?.(0.55, "Uploading ciphertext to edge vault...");
  const initRes = await fetch(`${SIGNALING_AND_SHARE_ORIGIN}/share`, {
    method: "POST",
    headers: {
      "Content-Type": "application/octet-stream",
      "X-WTE-TTL-Hours": String(params.ttlHours),
      "X-WTE-Burn": params.burnAfterRead ? "1" : "0",
      "X-WTE-Size": String(packageBlob.size),
    },
    body: packageBlob,
  });

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => "");
    throw new Error(errText || `Cloud share unavailable (HTTP ${initRes.status}).`);
  }

  const json = (await initRes.json()) as {
    id: string;
    expiresAt: string;
    burnAfterRead: boolean;
  };
  params.onProgress?.(1, "Encrypted share link ready");

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://webtoolseasy.com";
  return {
    shareId: json.id,
    shareUrl: `${origin}/s?id=${encodeURIComponent(json.id)}#k=${keyString}`,
    keyString,
    expiresAt: json.expiresAt,
    burnAfterRead: json.burnAfterRead,
    sizeBytes: header.size,
  };
}

export async function downloadAndDecryptCloudShare(params: {
  shareId: string;
  keyString: string;
  onProgress?: (fraction: number, message: string) => void;
}): Promise<{
  blob: Blob;
  header: EncryptedMetadataHeader;
}> {
  params.onProgress?.(0.1, "Fetching encrypted payload...");
  const res = await fetch(
    `${SIGNALING_AND_SHARE_ORIGIN}/share/${encodeURIComponent(params.shareId)}`,
    { cache: "no-store" },
  );
  if (!res.ok) {
    if (res.status === 404 || res.status === 410) {
      throw new Error("This encrypted share link has expired or was already downloaded.");
    }
    throw new Error(`Failed to fetch share (${res.status}).`);
  }

  const packageBlob = await res.blob();
  params.onProgress?.(0.6, "Decrypting in your browser with AES-256-GCM...");
  const decrypted = await decryptWtePackage({
    packageBlob,
    keyString: params.keyString,
    onProgress: (f) =>
      params.onProgress?.(0.6 + f * 0.4, "Decrypting verified chunks..."),
  });
  return decrypted;
}
