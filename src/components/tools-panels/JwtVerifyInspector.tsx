"use client";

import React, { useMemo, useState } from "react";
import { importJWK, jwtVerify } from "jose";
import { trackEvent } from "@/lib/analytics/trackEvent";

const OIDC_CLAIMS: Record<string, string> = {
  iss: "Issuer — who created and signed this token",
  sub: "Subject — unique user or service identifier",
  aud: "Audience — intended recipient(s) of this token",
  exp: "Expiration Time — UNIX timestamp after which token is invalid",
  nbf: "Not Before — token is not valid prior to this UNIX timestamp",
  iat: "Issued At — when the token was created",
  jti: "JWT ID — unique token identifier for replay protection",
  scope: "OAuth 2.0 space-delimited scopes granted",
  email: "End-user email claim (OIDC)",
  azp: "Authorized party (client ID that requested the token)",
};

interface JwtVerifyInspectorProps {
  token: string;
  decodedPayloadJson: string;
}

export function JwtVerifyInspector({
  token,
  decodedPayloadJson,
}: JwtVerifyInspectorProps) {
  const [jwkInput, setJwkInput] = useState("");
  const [hmacSecret, setHmacSecret] = useState("");
  const [verifyStatus, setVerifyStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const parsedPayload = useMemo(() => {
    try {
      return JSON.parse(decodedPayloadJson) as Record<string, unknown>;
    } catch {
      return null;
    }
  }, [decodedPayloadJson]);

  const expInfo = useMemo(() => {
    if (!parsedPayload || typeof parsedPayload.exp !== "number") return null;
    const expMs = parsedPayload.exp * 1000;
    const diffMin = Math.round((expMs - Date.now()) / 60_000);
    const expired = expMs < Date.now();
    return {
      expired,
      iso: new Date(expMs).toISOString(),
      label: expired
        ? `Expired (${Math.abs(diffMin)} min ago)`
        : `Active (expires in ${diffMin} min)`,
    };
  }, [parsedPayload]);

  const claimDocs = useMemo(() => {
    if (!parsedPayload) return [];
    return Object.keys(parsedPayload)
      .filter((k) => k in OIDC_CLAIMS)
      .map((k) => ({ key: k, desc: OIDC_CLAIMS[k] }));
  }, [parsedPayload]);

  const verifySignature = async () => {
    setVerifyStatus(null);
    if (!token.trim()) {
      setVerifyStatus({ ok: false, message: "Paste a JWT token first." });
      return;
    }
    try {
      if (jwkInput.trim()) {
        const jwk = JSON.parse(jwkInput);
        const key = await importJWK(jwk);
        const res = await jwtVerify(token.trim(), key);
        setVerifyStatus({
          ok: true,
          message: `Signature VALID (${res.protectedHeader.alg}) verified locally with JWK!`,
        });
        trackEvent("jwt_verified", { alg: String(res.protectedHeader.alg), mode: "jwk" });
      } else if (hmacSecret.trim()) {
        const secretBytes = new TextEncoder().encode(hmacSecret);
        const res = await jwtVerify(token.trim(), secretBytes);
        setVerifyStatus({
          ok: true,
          message: `Signature VALID (${res.protectedHeader.alg}) verified locally with HMAC secret!`,
        });
        trackEvent("jwt_verified", { alg: String(res.protectedHeader.alg), mode: "hmac" });
      } else {
        setVerifyStatus({
          ok: false,
          message: "Provide either a public JWK JSON (RS256/ES256/EdDSA) or an HMAC secret.",
        });
      }
    } catch (err) {
      setVerifyStatus({
        ok: false,
        message: err instanceof Error ? err.message : "Signature verification failed.",
      });
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/70 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Local Signature &amp; OIDC Claims Inspector (Zero Upload)
        </h3>
        {expInfo && (
          <span
            title={expInfo.iso}
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              expInfo.expired
                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            }`}
          >
            {expInfo.label}
          </span>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label
            htmlFor="jwt-jwk-input"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Public JWK JSON (RS256 / ES256 / EdDSA)
          </label>
          <textarea
            id="jwt-jwk-input"
            rows={3}
            value={jwkInput}
            onChange={(e) => setJwkInput(e.target.value)}
            placeholder='{"kty":"RSA","n":"...","e":"AQAB"}'
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <div className="flex flex-col justify-between gap-2">
          <div>
            <label
              htmlFor="jwt-hmac-input"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Or HMAC Secret (HS256 / HS384 / HS512)
            </label>
            <input
              id="jwt-hmac-input"
              type="text"
              value={hmacSecret}
              onChange={(e) => setHmacSecret(e.target.value)}
              placeholder="my-secret-key"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => void verifySignature()}
            className="self-start rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
          >
            Verify Signature Locally
          </button>
        </div>
      </div>

      {verifyStatus && (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
            verifyStatus.ok
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
          }`}
        >
          {verifyStatus.message}
        </div>
      )}

      {claimDocs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {claimDocs.map((c) => (
            <span
              key={c.key}
              title={c.desc}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
            >
              <code className="font-bold text-blue-700 dark:text-blue-400">{c.key}</code>
              <span className="ml-1.5 opacity-80">{c.desc.split("—")[0].trim()}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
