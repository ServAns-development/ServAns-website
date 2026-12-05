import { NextResponse } from "next/server";
import { getConnections } from "@/lib/connections";
import { getCurrentUser } from "@/lib/session";
import { DiscordRoleError, syncDiscordRoles } from "@/lib/discord-roles";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in first.", 401);
  }

  const connections = await getConnections(user.id);
  if (!connections.discord) {
    return jsonError("Connect Discord before syncing roles.", 400);
  }

  try {
    const result = await syncDiscordRoles(connections.discord.id, user);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof DiscordRoleError) {
      return jsonError(error.message, error.status);
    }
    console.error("Discord role sync failed", error);
    return jsonError("Could not sync Discord roles. Try again later.", 500);
  }
}
