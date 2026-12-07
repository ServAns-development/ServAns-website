import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { cookieSecure } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import { safeNextPath } from "@/lib/next-path";
import {
  DISCORD_OAUTH_COOKIE,
  discordClientId,
  discordClientSecret,
  discordRedirectUri,
} from "@/lib/connections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const clientId = discordClientId();
  if (!clientId || !discordClientSecret()) {
    return NextResponse.redirect(new URL("/dashboard/settings?discord=unconfigured", request.url));
  }

  const state = randomBytes(24).toString("base64url");
  const next = safeNextPath(url.searchParams.get("next"));
  const redirectUri = discordRedirectUri(url.origin);

  const authorize = new URL("https://discord.com/oauth2/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("scope", "identify");
  authorize.searchParams.set("state", state);

  const response = NextResponse.redirect(authorize);
  response.cookies.set({
    name: DISCORD_OAUTH_COOKIE,
    value: JSON.stringify({ state, userId: user.id, next }),
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: 10 * 60,
  });
  return response;
}
