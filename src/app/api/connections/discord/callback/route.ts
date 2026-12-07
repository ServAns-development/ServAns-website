import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/session";
import { safeNextPath } from "@/lib/next-path";
import {
  DISCORD_OAUTH_COOKIE,
  discordClientId,
  discordClientSecret,
  discordRedirectUri,
  findUserByDiscordId,
  saveDiscordConnection,
} from "@/lib/connections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DiscordProfile = {
  id?: unknown;
  username?: unknown;
  global_name?: unknown;
  avatar?: unknown;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const store = await cookies();
  let expected: { state?: unknown; userId?: unknown; next?: unknown } | null = null;
  try {
    expected = JSON.parse(store.get(DISCORD_OAUTH_COOKIE)?.value ?? "null");
  } catch {
    expected = null;
  }
  // Return the user to the page that started the connection (for example an
  // application form), falling back to the settings page.
  const nextPath = safeNextPath(expected?.next) ?? "/dashboard/settings";

  function finish(result: string): NextResponse {
    const target = new URL(nextPath, request.url);
    target.searchParams.set("discord", result);
    const response = NextResponse.redirect(target);
    response.cookies.set({
      name: DISCORD_OAUTH_COOKIE,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  }

  if (url.searchParams.get("error")) {
    return finish("cancelled");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (
    !code ||
    !state ||
    !expected ||
    typeof expected.state !== "string" ||
    typeof expected.userId !== "string" ||
    expected.state !== state ||
    expected.userId !== user.id
  ) {
    return finish("state");
  }

  const clientId = discordClientId();
  const clientSecret = discordClientSecret();
  if (!clientId || !clientSecret) {
    return finish("unconfigured");
  }

  try {
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: discordRedirectUri(url.origin),
      }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) {
      const detail = await tokenResponse.text().catch(() => "");
      console.error(
        "Discord token exchange failed",
        tokenResponse.status,
        detail.slice(0, 500),
      );
      return finish("failed");
    }
    const token = (await tokenResponse.json()) as { access_token?: unknown };
    if (typeof token.access_token !== "string") {
      console.error("Discord token exchange returned no access_token");
      return finish("failed");
    }

    const profileResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
    });
    if (!profileResponse.ok) {
      console.error("Discord profile request failed", profileResponse.status);
      return finish("failed");
    }
    const profile = (await profileResponse.json()) as DiscordProfile;
    if (typeof profile.id !== "string" || typeof profile.username !== "string") {
      return finish("failed");
    }

    const existing = await findUserByDiscordId(profile.id);
    if (existing && existing.id !== user.id) {
      return finish("taken");
    }

    await saveDiscordConnection(user.id, {
      id: profile.id,
      username: profile.username,
      globalName:
        typeof profile.global_name === "string" && profile.global_name ? profile.global_name : null,
      avatar: typeof profile.avatar === "string" && profile.avatar ? profile.avatar : null,
    });
    return finish("connected");
  } catch (error) {
    console.error("Discord OAuth callback failed", error);
    return finish("failed");
  }
}
