import { NextResponse } from "next/server";
import { isIP } from "node:net";
import { findByKey, recordIngest } from "@/lib/servers";
import { parseIngestPayload, IngestValidationError } from "@/lib/validate";
import { pluginSettings } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  const key = match?.[1]?.trim();
  if (!key) {
    return NextResponse.json({ error: "Missing server key. Use Authorization: Bearer <key>." }, { status: 401 });
  }

  const server = await findByKey(key);
  if (!server) {
    return NextResponse.json(
      { error: "Invalid server key. Create a new server on the dashboard or rotate this server's key." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 });
  }

  try {
    const payload = parseIngestPayload(body);
    await recordIngest(server, payload, uploadIp(request));
    return NextResponse.json({
      ok: true,
      server: { id: server.id, name: server.name },
      settings: pluginSettings(server.settings),
      receivedAt: Date.now(),
    });
  } catch (error) {
    if (error instanceof IngestValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Ingest failed", error);
    return NextResponse.json({ error: "Could not store sample" }, { status: 500 });
  }
}

/**
 * The plugin uploads from the machine that hosts the Minecraft server, so the
 * request address is the best available hint for where that server lives.
 */
function uploadIp(request: Request): string | null {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = realIp || forwarded;
  if (!candidate) {
    return null;
  }

  const bracketed = candidate.match(/^\[([^\]]+)\](?::\d+)?$/);
  const host = bracketed ? bracketed[1] : candidate;
  if (isIP(host)) {
    return host;
  }
  // Some proxies forward IPv4 addresses with a port attached.
  const ipv4 = host.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  return ipv4 && isIP(ipv4[1]) ? ipv4[1] : null;
}
