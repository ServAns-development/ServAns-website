import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { cookieSecure, createSessionToken } from "@/lib/auth";
import { mergeAccountTokens, readAccountCookie } from "@/lib/accounts";
import { setAccountsCookie, withSessionToken } from "@/lib/http";
import { findUserById } from "@/lib/session";
import { safeNextPath } from "@/lib/next-path";
import { resolveGoogleUser } from "@/lib/google-auth";
import {
  GOOGLE_OAUTH_COOKIE,
  googleClientId,
  googleClientSecret,
  googleConfigured,
  googleRedirectUri,
} from "@/lib/google-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GoogleUserInfo = {
  sub?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const store = await cookies();
  let expected: {
    state?: unknown;
    verifier?: unknown;
    next?: unknown;
    from?: unknown;
  } | null = null;
  try {
    expected = JSON.parse(store.get(GOOGLE_OAUTH_COOKIE)?.value ?? "null");
  } catch {
    expected = null;
  }

  const from = expected?.from === "login" ? "login" : "register";
  const nextPath = safeNextPath(expected?.next);

  function clearStateCookie(response: NextResponse): NextResponse {
    response.cookies.set({
      name: GOOGLE_OAUTH_COOKIE,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecure(),
      path: "/api/auth/google",
      maxAge: 0,
    });
    return response;
  }

  function fail(reason: string): NextResponse {
    const target = new URL(`/${from}`, request.url);
    target.searchParams.set("google", reason);
    return clearStateCookie(NextResponse.redirect(target));
  }

  if (url.searchParams.get("error")) {
    return fail("cancelled");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (
    !code ||
    !state ||
    !expected ||
    typeof expected.state !== "string" ||
    typeof expected.verifier !== "string" ||
    expected.state.length !== state.length ||
    !timingSafeEqual(Buffer.from(expected.state), Buffer.from(state))
  ) {
    return fail("state");
  }

  if (!googleConfigured()) {
    return fail("unconfigured");
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: googleClientId(),
        client_secret: googleClientSecret(),
        grant_type: "authorization_code",
        code,
        redirect_uri: googleRedirectUri(url.origin),
        code_verifier: expected.verifier,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenResponse.ok) {
      const detail = await tokenResponse.text().catch(() => "");
      console.error(
        "Google token exchange failed",
        tokenResponse.status,
        detail.slice(0, 500),
      );
      return fail("failed");
    }
    const token = (await tokenResponse.json()) as { access_token?: unknown };
    if (typeof token.access_token !== "string") {
      console.error("Google token exchange returned no access_token");
      return fail("failed");
    }

    const profileResponse = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${token.access_token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!profileResponse.ok) {
      console.error("Google profile request failed", profileResponse.status);
      return fail("failed");
    }

    const profile = (await profileResponse.json()) as GoogleUserInfo;
    const sub = typeof profile.sub === "string" ? profile.sub.trim() : "";
    const rawEmail = typeof profile.email === "string" ? profile.email.trim().toLowerCase() : "";
    if (
      !sub ||
      !rawEmail ||
      rawEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
    ) {
      return fail("failed");
    }
    // Google only confirms ownership when email_verified is strictly true.
    if (profile.email_verified !== true) {
      return fail("unverified");
    }

    const name = typeof profile.name === "string" ? profile.name : "";
    const resolved = await resolveGoogleUser({ sub, email: rawEmail, name });
    if (!resolved.ok) {
      return fail("conflict");
    }

    const user = await findUserById(resolved.userId);
    if (!user) {
      return fail("failed");
    }

    const { sessionToken, tokens } = await readAccountCookie();
    const session = createSessionToken(user.id, user.password_changed_at);
    const nextTokens = mergeAccountTokens(session, sessionToken, tokens);

    const target = new URL(nextPath ?? "/dashboard", request.url);
    const response = NextResponse.redirect(target);
    withSessionToken(response, session);
    setAccountsCookie(response, nextTokens);
    return clearStateCookie(response);
  } catch (error) {
    console.error("Google OAuth callback failed", error);
    return fail("failed");
  }
}
