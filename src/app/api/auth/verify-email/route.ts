import { NextResponse } from "next/server";
import { jsonError, readJson, setAccountsCookie, withSessionToken } from "@/lib/http";
import { consumeVerificationToken } from "@/lib/email-verification";
import { findUserById } from "@/lib/session";
import { createSessionToken } from "@/lib/auth";
import { mergeAccountTokens, readAccountCookie } from "@/lib/accounts";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ipLimit = rateLimit(
    `verify-email:ip:${clientIp(request) ?? "unknown"}`,
    20,
    15 * 60 * 1000,
  );
  if (!ipLimit.ok) {
    return rateLimitedResponse(ipLimit.retryAfterSeconds);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const token = typeof input.token === "string" ? input.token.trim() : "";
  if (!token) {
    return jsonError("This confirmation link is missing its token.", 400);
  }

  const result = await consumeVerificationToken(token);
  if (!result.ok) {
    return jsonError(
      result.reason === "expired"
        ? "This confirmation link has expired. Request a new one from the sign-in page."
        : "This confirmation link is invalid or has already been used.",
      400,
    );
  }

  const user = await findUserById(result.userId);
  if (!user) {
    return jsonError("This confirmation link is invalid or has already been used.", 400);
  }

  const { sessionToken, tokens } = await readAccountCookie();
  const session = createSessionToken(user.id, user.password_changed_at);
  const nextTokens = mergeAccountTokens(session, sessionToken, tokens);

  const response = NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, plan: user.plan },
  });
  withSessionToken(response, session);
  return setAccountsCookie(response, nextTokens);
}
