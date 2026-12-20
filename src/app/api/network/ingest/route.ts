import { NextResponse } from "next/server";
import { findNetworkByKey, isNetworkActive } from "@/lib/network-membership";
import {
  NetworkValidationError,
  parseNetworkIngestPayload,
} from "@/lib/network-validate";
import { recordNetworkIngest } from "@/lib/networks";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Ingest endpoint for the Velocity/BungeeCord proxy plugins. The shared
 * network key identifies the network and is the only credential required.
 */
export async function POST(request: Request) {
  const hostIp = clientIp(request);
  const sourceLimit = rateLimit(`network-ingest:ip:${hostIp ?? "unknown"}`, 300, 60 * 1000);
  if (!sourceLimit.ok) {
    return rateLimitedResponse(sourceLimit.retryAfterSeconds);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  const key = match?.[1]?.trim();
  if (!key) {
    return NextResponse.json(
      { error: "Missing network key. Use Authorization: Bearer <network key>." },
      { status: 401 },
    );
  }

  const network = await findNetworkByKey(key);
  if (!network) {
    return NextResponse.json(
      { error: "Invalid network key. Create a network on the dashboard or rotate its key." },
      { status: 401 },
    );
  }

  const networkLimit = rateLimit(`network-ingest:network:${network.id}`, 120, 60 * 1000);
  if (!networkLimit.ok) {
    return rateLimitedResponse(networkLimit.retryAfterSeconds);
  }

  if (!(await isNetworkActive(network))) {
    return NextResponse.json(
      {
        error:
          "This network is paused because the free plan includes one active network. Upgrade to Premium or delete extra networks to resume it.",
      },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 });
  }

  try {
    const payload = parseNetworkIngestPayload(body);
    await recordNetworkIngest(network, payload, hostIp);
    return NextResponse.json({
      ok: true,
      network: { id: network.id, name: network.name },
      receivedAt: Date.now(),
    });
  } catch (error) {
    if (error instanceof NetworkValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Network ingest failed", error);
    return NextResponse.json({ error: "Could not store network heartbeat" }, { status: 500 });
  }
}
