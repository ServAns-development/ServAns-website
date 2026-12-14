import { isIP } from "node:net";

/**
 * Extracts the client address from proxy headers. Returns null when neither
 * header carries a syntactically valid IPv4/IPv6 address.
 */
export function clientIp(request: Request): string | null {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return normalizeIp(realIp) ?? normalizeIp(forwarded);
}

export function normalizeIp(candidate: string | null | undefined): string | null {
  if (!candidate) {
    return null;
  }
  const bracketed = candidate.match(/^\[([^\]]+)\](?::\d+)?$/);
  const host = bracketed ? bracketed[1] : candidate;
  if (isIP(host)) {
    return host;
  }
  // Some proxies forward IPv4 addresses with a port attached.
  const ipv4 = host.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  return ipv4 && isIP(ipv4[1]) === 4 ? ipv4[1] : null;
}
