import type { Document } from "mongodb";
import { getDb, isDuplicateKeyError } from "./db";

const COLLECTION = "rate_limits";

type RateLimitDocument = Document & {
  _id: string;
  count?: number;
  reset_at?: Date;
};

export type DurableRateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

/**
 * Fixed-window counter stored in MongoDB, so limits are shared across
 * serverless instances (the in-memory limiter in rate-limit.ts is per process).
 *
 * Each call atomically increments `count` and starts a new window once
 * `reset_at` has passed. Documents are removed by the TTL index in db.ts.
 */
export async function durableRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  retried = false,
): Promise<DurableRateLimitResult> {
  const db = await getDb();
  const collection = db.collection<RateLimitDocument>(COLLECTION);
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const windowExpired = {
    $or: [
      { $eq: [{ $type: "$reset_at" }, "missing"] },
      { $lte: ["$reset_at", now] },
    ],
  };

  try {
    const doc = await collection.findOneAndUpdate(
      { _id: key },
      [
        {
          $set: {
            count: {
              $cond: [windowExpired, 1, { $add: [{ $ifNull: ["$count", 0] }, 1] }],
            },
            reset_at: {
              $cond: [windowExpired, resetAt, "$reset_at"],
            },
          },
        },
      ],
      { upsert: true, returnDocument: "after" },
    );

    const count = Number(doc?.count) || 0;
    if (count > limit) {
      const reset =
        doc?.reset_at instanceof Date ? doc.reset_at.getTime() : resetAt.getTime();
      return {
        ok: false,
        retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
      };
    }
    return { ok: true };
  } catch (error) {
    // Two first requests for a new key can race on the upsert. One retry
    // joins the winner's document and is counted correctly.
    if (isDuplicateKeyError(error) && !retried) {
      return durableRateLimit(key, limit, windowMs, true);
    }
    throw error;
  }
}
