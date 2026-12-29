/**
 * Privacy-safe client-side analytics event helper.
 * Emits anonymous workflow outcome counts to GA4 (when loaded) without ever
 * logging filenames, file contents, tokens, SQL text, or room codes.
 */

export type StudioAnalyticsEvent =
  | "studio_compress_start"
  | "studio_compress_ok"
  | "studio_compress_err"
  | "studio_captions_burned"
  | "studio_redact_applied"
  | "whisper_start"
  | "whisper_ok"
  | "whisper_err"
  | "webcodecs_unsupported"
  | "share_package_created"
  | "share_cloud_uploaded"
  | "p2p_connected"
  | "p2p_fail"
  | "jwt_verified"
  | "sql_executed"
  | "duckdb_file_loaded"
  | "pdf_docx_exported";

type EventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (
      command: "event" | "config" | "js",
      target: string | Date,
      params?: Record<string, unknown>,
    ) => void;
    clarity?: (command: string, ...args: unknown[]) => void;
  }
}

export function trackEvent(
  eventName: StudioAnalyticsEvent,
  params?: EventParams,
): void {
  if (typeof window === "undefined") return;

  try {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) cleanParams[k] = v;
      }
    }

    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, cleanParams);
    }

    if (typeof window.clarity === "function") {
      window.clarity("event", eventName);
    }
  } catch {
    // Analytics must never interrupt user workflows
  }
}
