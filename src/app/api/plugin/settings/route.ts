import { NextResponse } from "next/server";
import { findByKey } from "@/lib/servers";
import { pluginSettings } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  const key = match?.[1]?.trim();
  if (!key) {
    return NextResponse.json(
      { error: "Missing server key. Use Authorization: Bearer <key>." },
      { status: 401 },
    );
  }

  const server = await findByKey(key);
  if (!server) {
    return NextResponse.json(
      { error: "Invalid server key. Create a new server on the dashboard or rotate this server's key." },
      { status: 401 },
    );
  }

  return NextResponse.json({
    ok: true,
    server: { id: server.id, name: server.name },
    settings: pluginSettings(server.settings),
    fetchedAt: Date.now(),
  });
}
