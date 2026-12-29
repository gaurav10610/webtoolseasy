/**
 * Shared WebRTC ICE server helper.
 * Fetches short-lived Cloudflare Realtime TURN credentials from the signaling
 * worker when configured (1 TB/mo free egress), gracefully falling back to
 * reliable public STUN servers.
 */

export const SIGNALING_HTTP_ORIGIN =
  process.env.NEXT_PUBLIC_SIGNALING_HTTP_ORIGIN ||
  "https://webtoolseasy-signaling.gaurav10610.workers.dev";

export const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
];

let cachedIceServers: RTCIceServer[] | null = null;
let cacheExpiresAt = 0;

export function getEnvIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [...DEFAULT_STUN_SERVERS];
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

export async function fetchIceServers(): Promise<RTCIceServer[]> {
  if (cachedIceServers && Date.now() < cacheExpiresAt) {
    return cachedIceServers;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${SIGNALING_HTTP_ORIGIN}/turn-credentials`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as { iceServers?: RTCIceServer[] };
      if (Array.isArray(json.iceServers) && json.iceServers.length > 0) {
        cachedIceServers = json.iceServers;
        // Cache for 10 minutes (worker issues 1-hour credentials)
        cacheExpiresAt = Date.now() + 10 * 60 * 1000;
        return cachedIceServers;
      }
    }
  } catch {
    // Graceful STUN fallback
  }

  return getEnvIceServers();
}
