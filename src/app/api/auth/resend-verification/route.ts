import { NextResponse } from "next/server";
import { jsonError, readJson } from "@/lib/http";
import { findUserByEmail } from "@/lib/session";
import { issueVerificationEmail } from "@/lib/email-verification";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";
import { durableRateLimit } from "@/lib/durable-rate-limit";

export const runtime = "nodejs";

/**
 * Re-sends the account confirmation email.
 *
 * Rate limits sit in several layers: in-memory per-IP and per-address buckets
 * (fast, per process), the same buckets persisted in MongoDB so serverless
 * instances share them, plus a 60s cooldown and hourly cap per account inside
 * issueVerificationEmail(). The response is intentionally generic so this
 * endpoint cannot be used to discover which addresses exist.
 */
export async function POST(request: Request) {
  const ip = clientIp(request) ?? "unknown";
  const ipLimit = rateLimit(`resend-verification:ip:${ip}`, 10, 15 * 60 * 1000);
  if (!ipLimit.ok) {
    return rateLimitedResponse(ipLimit.retryAfterSeconds);
  }
  const durableIpLimit = await durableRateLimit(
    `resend-verification:ip:${ip}`,
    10,
    15 * 60 * 1000,
  );
  if (!durableIpLimit.ok) {
    return rateLimitedResponse(durableIpLimit.retryAfterSeconds);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonError("Enter a valid email address");
  }

  // Counted before the lookup, so this throttle behaves the same whether the
  // address belongs to an account or not.
  const addressLimit = rateLimit(`resend-verification:email:${email}`, 5, 15 * 60 * 1000);
  if (!addressLimit.ok) {
    return rateLimitedResponse(addressLimit.retryAfterSeconds);
  }
  const durableAddressLimit = await durableRateLimit(
    `resend-verification:email:${email}`,
    5,
    15 * 60 * 1000,
  );
  if (!durableAddressLimit.ok) {
    return rateLimitedResponse(durableAddressLimit.retryAfterSeconds);
  }

  const generic = NextResponse.json({
    ok: true,
    message: "If that address belongs to an unconfirmed account, a new link is on its way.",
  });

  const user = await findUserByEmail(email);
  if (!user || user.email_verified) {
    return generic;
  }

  const issued = await issueVerificationEmail(user);
  if (!issued.ok) {
    if (issued.reason === "send") {
      return jsonError(
        "We could not send the confirmation email. Please try again in a moment.",
        502,
      );
    }
    if (issued.reason === "limit") {
      return rateLimitedResponse(issued.retryAfterSeconds);
    }
    // Cooldown: the account already has a link from the last minute.
    return generic;
  }

  return generic;
}
