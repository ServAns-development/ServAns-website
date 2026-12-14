import { NextResponse } from "next/server";
import { findByKey, recordIngest } from "@/lib/servers";
import { parseIngestPayload, IngestValidationError } from "@/lib/validate";
import { pluginSettings } from "@/lib/settings";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const hostIp = clientIp(request);
  const sourceLimit = rateLimit(`ingest:ip:${hostIp ?? "unknown"}`, 300, 60 * 1000);
  if (!sourceLimit.ok) {
    return rateLimitedResponse(sourceLimit.retryAfterSeconds);
  }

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

  // A plugin stuck retrying must not be able to flood the write path.
  const serverLimit = rateLimit(`ingest:server:${server.id}`, 60, 60 * 1000);
  if (!serverLimit.ok) {
    return rateLimitedResponse(serverLimit.retryAfterSeconds);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 });
  }

  try {
    const payload = parseIngestPayload(body);
    // Samples must move forward. A plugin with a lagging clock (or a replayed
    // request) must not be able to insert history behind samples we already
    // have, which would skew session and daily-presence bookkeeping.
    const lastSeen = server.last_seen_at ?? 0;
    if (lastSeen > 0 && payload.timestamp <= lastSeen) {
      return NextResponse.json(
        {
          error:
            "Sample timestamp is not newer than the last accepted sample. Check the server clock.",
        },
        { status: 409 },
      );
    }
    await recordIngest(server, payload, hostIp);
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
