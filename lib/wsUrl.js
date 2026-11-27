export function resolveWsUrls() {
  if (typeof window === "undefined") {
    const primary = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001";
    const fallback = process.env.NEXT_PUBLIC_WS_FALLBACK_URL || primary;
    return { WS_PRIMARY: primary, WS_FALLBACK: fallback };
  }

  const isHttps = window.location.protocol === "https:";
  const proto = isHttps ? "wss:" : "ws:";
  const isLocalHost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

  const gatewayUrl = `${proto}//${window.location.host}/ws`;
  const devSocketUrl = isLocalHost ? "ws://localhost:3001" : gatewayUrl;

  const primary = process.env.NEXT_PUBLIC_WS_URL || (isLocalHost ? devSocketUrl : gatewayUrl);
  const fallback = process.env.NEXT_PUBLIC_WS_FALLBACK_URL || (isLocalHost ? gatewayUrl : gatewayUrl);
  return { WS_PRIMARY: primary, WS_FALLBACK: fallback };
}
