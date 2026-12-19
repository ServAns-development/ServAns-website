import { NextResponse } from "next/server";
import { jsonError, readJson } from "@/lib/http";
import { findUserByEmail } from "@/lib/session";
import { issueVerificationEmail } from "@/lib/email-verification";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * Re-sends the account confirmation email.
 *
 * Rate limits sit in two layers: an in-memory per-IP bucket and a per-address
 * bucket for the endpoint, plus a persisted 60s cooldown and hourly cap per
 * account inside issueVerificationEmail(). The response is intentionally
 * generic so this endpoint cannot be used to discover which addresses exist.
 */
export async function POST(request: Request) {
  const ip = clientIp(request) ?? "unknown";
  const ipLimit = rateLimit(`resend-verification:ip:${ip}`, 10, 15 * 60 * 1000);
  if (!ipLimit.ok) {
    return rateLimitedResponse(ipLimit.retryAfterSeconds);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!email || email.length > 254) {
    return jsonError("Enter a valid email address");
  }

  // Counted before the lookup, so this throttle behaves the same whether the
  // address belongs to an account or not.
  const addressLimit = rateLimit(`resend-verification:email:${email}`, 5, 15 * 60 * 1000);
  if (!addressLimit.ok) {
    return rateLimitedResponse(addressLimit.retryAfterSeconds);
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
    // Cooldown or hourly cap: the account already has a recent link.
    return generic;
  }

  return generic;
}
