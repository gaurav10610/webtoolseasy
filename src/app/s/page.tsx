"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  decryptWtePackage,
  downloadAndDecryptCloudShare,
  type EncryptedMetadataHeader,
} from "@/lib/share/cryptoShare";
import { formatBytesCompact } from "@/lib/media-studio/bitrate";

function parseHashKey(): string {
  if (typeof window === "undefined") return "";
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("k") || "";
}

function DecryptShareInner() {
  const searchParams = useSearchParams();
  const shareId = searchParams.get("id") || "";

  const [keyInput, setKeyInput] = useState("");
  const [status, setStatus] = useState<
    "idle" | "working" | "ready" | "error"
  >("idle");
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [errorText, setErrorText] = useState("");
  const [decryptedUrl, setDecryptedUrl] = useState("");
  const [header, setHeader] = useState<EncryptedMetadataHeader | null>(null);
  const [localPackageFile, setLocalPackageFile] = useState<File | null>(null);

  useEffect(() => {
    const k = parseHashKey();
    if (k) {
      setKeyInput(k);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (decryptedUrl) URL.revokeObjectURL(decryptedUrl);
    };
  }, [decryptedUrl]);

  const runCloudDecrypt = useCallback(
    async (id: string, key: string) => {
      if (!id || !key.trim()) return;
      setStatus("working");
      setErrorText("");
      setProgress(10);
      setStatusText("Fetching encrypted ciphertext...");
      try {
        const res = await downloadAndDecryptCloudShare({
          shareId: id,
          keyString: key,
          onProgress: (frac, msg) => {
            setProgress(Math.round(frac * 100));
            setStatusText(msg);
          },
        });
        if (decryptedUrl) URL.revokeObjectURL(decryptedUrl);
        setDecryptedUrl(URL.createObjectURL(res.blob));
        setHeader(res.header);
        setStatus("ready");
        setStatusText("Decrypted locally in your browser.");
      } catch (err) {
        setStatus("error");
        setErrorText(
          err instanceof Error ? err.message : "Unable to decrypt payload.",
        );
      }
    },
    [decryptedUrl],
  );

  useEffect(() => {
    const hashKey = parseHashKey();
    if (shareId && hashKey && status === "idle") {
      void runCloudDecrypt(shareId, hashKey);
    }
  }, [shareId, runCloudDecrypt, status]);

  const handleDecryptLocalFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (shareId && !localPackageFile) {
      await runCloudDecrypt(shareId, keyInput);
      return;
    }
    if (!localPackageFile || !keyInput.trim()) {
      setErrorText("Select a .wte encrypted package and enter its decryption key.");
      setStatus("error");
      return;
    }

    setStatus("working");
    setErrorText("");
    setProgress(5);
    setStatusText("Decrypting .wte package locally with AES-256-GCM...");
    try {
      const res = await decryptWtePackage({
        packageBlob: localPackageFile,
        keyString: keyInput,
        onProgress: (frac) => setProgress(Math.round(frac * 100)),
      });
      if (decryptedUrl) URL.revokeObjectURL(decryptedUrl);
      setDecryptedUrl(URL.createObjectURL(res.blob));
      setHeader(res.header);
      setStatus("ready");
      setStatusText("Package decrypted cleanly in browser memory.");
    } catch (err) {
      setStatus("error");
      setErrorText(
        err instanceof Error
          ? err.message
          : "Wrong key or invalid .wte file.",
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              End-to-End AES-256-GCM Zero-Knowledge
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Encrypted File Vault & Offline Package Decryptor
            </h1>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Open Media Studio
          </Link>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          Decryption keys stay strictly inside your browser URL fragment (<code>#k=...</code>) or pasted field and are never sent to our servers.
        </p>

        <form onSubmit={handleDecryptLocalFile} className="mt-6 space-y-4">
          {!shareId && (
            <div>
              <label
                htmlFor="wte-file-input"
                className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Select Encrypted <code>.wte</code> File
              </label>
              <input
                id="wte-file-input"
                type="file"
                accept=".wte,application/octet-stream"
                onChange={(e) => {
                  setLocalPackageFile(e.target.files?.[0] ?? null);
                  if (status === "error") {
                    setStatus("idle");
                    setErrorText("");
                  }
                }}
                className="block w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="wte-key-input"
              className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Decryption Key (256-bit Base64URL)
            </label>
            <input
              id="wte-key-input"
              type="text"
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                if (status === "error") {
                  setStatus("idle");
                  setErrorText("");
                }
              }}
              placeholder="Paste the decryption key after #k=..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={status === "working"}
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {status === "working"
              ? "Decrypting..."
              : shareId
                ? "Download & Decrypt Link"
                : "Decrypt Local .wte File"}
          </button>
        </form>

        {status === "working" && (
          <div className="mt-5 space-y-2 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
            <div className="flex items-center justify-between text-xs font-medium text-blue-800 dark:text-blue-200">
              <span>{statusText}</span>
              <span>{progress}%</span>
            </div>
            <progress value={progress} max={100} className="w-full" />
          </div>
        )}

        {status === "error" && errorText && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorText}
          </div>
        )}

        {status === "ready" && header && decryptedUrl && (
          <div className="mt-6 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {header.name}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {header.mimeType} • {formatBytesCompact(header.size)}
                </p>
              </div>
              <a
                href={decryptedUrl}
                download={header.name}
                className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Save Decrypted File
              </a>
            </div>

            {header.mimeType.startsWith("video/") && (
              <video
                src={decryptedUrl}
                controls
                className="max-h-96 w-full rounded-lg bg-black"
              />
            )}
            {header.mimeType.startsWith("audio/") && (
              <audio src={decryptedUrl} controls className="w-full" />
            )}
            {header.mimeType.startsWith("image/") && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={decryptedUrl}
                alt={header.name}
                className="max-h-96 w-auto rounded-lg"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function EncryptedSharePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-8 text-sm text-slate-600 dark:text-slate-300">
          Initializing WebCrypto decryption environment...
        </div>
      }
    >
      <DecryptShareInner />
    </Suspense>
  );
}
