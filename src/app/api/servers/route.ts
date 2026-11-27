import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin, serverLimit } from "@/lib/session";
import { countServers, createServer, listServers, publicServer, ServerLimitError } from "@/lib/servers";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const servers = await listServers(user.id);
  return NextResponse.json({
    servers: servers.map(publicServer),
    count: servers.length,
    limit: isAdmin(user) ? null : serverLimit(user),
    admin: isAdmin(user),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }

  const body = await readJson(request);
  const name =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).name === "string"
      ? ((body as Record<string, unknown>).name as string)
      : "";

  try {
    const created = await createServer(user, name);
    return NextResponse.json(
      {
        server: publicServer(created.server),
        key: created.key,
        count: await countServers(user.id),
        limit: isAdmin(user) ? null : serverLimit(user),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ServerLimitError) {
      return jsonError(
        "You have reached the limit of 3 servers. Delete one first or ask an admin to upgrade your account.",
        403,
      );
    }
    throw error;
  }
}
