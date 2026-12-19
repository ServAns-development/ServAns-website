import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { cookieSecure } from "@/lib/auth";
import { safeNextPath } from "@/lib/next-path";
import {
  GOOGLE_OAUTH_COOKIE,
  googleClientId,
  googleConfigured,
  googleRedirectUri,
} from "@/lib/google-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const from = url.searchParams.get("from") === "login" ? "login" : "register";

  if (!googleConfigured()) {
    const fallback = new URL(`/${from}`, request.url);
    fallback.searchParams.set("google", "unconfigured");
    return NextResponse.redirect(fallback);
  }

  const state = randomBytes(32).toString("base64url");
  // PKCE: only this browser holds the verifier that redeems the auth code.
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const next = safeNextPath(url.searchParams.get("next"));
  const redirectUri = googleRedirectUri(url.origin);

  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.searchParams.set("client_id", googleClientId());
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", "openid email profile");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(authorize);
  response.cookies.set({
    name: GOOGLE_OAUTH_COOKIE,
    value: JSON.stringify({ state, verifier, next, from }),
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/api/auth/google",
    maxAge: 10 * 60,
  });
  return response;
}
