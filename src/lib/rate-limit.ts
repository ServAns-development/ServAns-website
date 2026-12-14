import { NextResponse } from "next/server";

type Entry = { count: number; resetAt: number };

const globalForLimits = globalThis as typeof globalThis & {
  servansRateLimits?: Map<string, Entry>;
};

/**
 * Upper bound on tracked buckets so a flood of unique keys (rotating
 * addresses, random identifiers) cannot grow the map without limit.
 */
const MAX_TRACKED_KEYS = 20_000;

function buckets(): Map<string, Entry> {
  if (!globalForLimits.servansRateLimits) {
    globalForLimits.servansRateLimits = new Map();
  }
  return globalForLimits.servansRateLimits;
}

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

/**
 * Fixed-window counter kept in process memory.
 *
 * This throttles per serverless instance: it stops a single source hammering
 * one instance, but instances do not share state. Deployments that fan out
 * across many instances should back this with a shared store (Redis, Mongo).
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const map = buckets();
  const existing = map.get(key);

  if (!existing || existing.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    if (map.size > MAX_TRACKED_KEYS) {
      prune(map, now);
    }
    return { ok: true };
  }

  existing.count += 1;
  if (existing.count > limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { ok: true };
}

function prune(map: Map<string, Entry>, now: number): void {
  for (const [key, entry] of map) {
    if (entry.resetAt <= now) {
      map.delete(key);
    }
  }
  if (map.size <= MAX_TRACKED_KEYS) {
    return;
  }
  // Still over budget after dropping expired buckets: evict oldest inserts.
  let overflow = map.size - MAX_TRACKED_KEYS;
  for (const key of map.keys()) {
    map.delete(key);
    overflow -= 1;
    if (overflow <= 0) {
      break;
    }
  }
}

export function rateLimitedResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: "Too many requests. Please wait a moment and try again." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}
