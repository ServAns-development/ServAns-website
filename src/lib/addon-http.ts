import { NextResponse } from "next/server";
import { clientIp } from "./client-ip";
import { rateLimit, rateLimitedResponse } from "./rate-limit";
import { findByKey, type ServerRecord } from "./servers";
import { ADDON_LIMITS } from "./addons-shared";

export type AddonAuthResult = { server: ServerRecord } | { response: NextResponse };

/**
 * Addon routes use the same server key and bearer auth as plugin ingest, with
 * their own rate-limit buckets so frequent addon updates cannot starve samples.
 */
export async function authenticateAddonRequest(request: Request): Promise<AddonAuthResult> {
  const hostIp = clientIp(request);
  const sourceLimit = rateLimit(`addons:ip:${hostIp ?? "unknown"}`, 600, 60 * 1000);
  if (!sourceLimit.ok) {
    return { response: rateLimitedResponse(sourceLimit.retryAfterSeconds) };
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  const key = match?.[1]?.trim();
  if (!key) {
    return {
      response: NextResponse.json(
        { error: "Missing server key. Use Authorization: Bearer <key>." },
        { status: 401 },
      ),
    };
  }

  const server = await findByKey(key);
  if (!server) {
    return {
      response: NextResponse.json(
        {
          error:
            "Invalid server key. Create a new server on the dashboard or rotate this server's key.",
        },
        { status: 401 },
      ),
    };
  }

  const serverLimit = rateLimit(`addons:server:${server.id}`, 240, 60 * 1000);
  if (!serverLimit.ok) {
    return { response: rateLimitedResponse(serverLimit.retryAfterSeconds) };
  }
  return { server };
}

export type AddonBodyResult = { body: unknown } | { response: NextResponse };

export async function readAddonBody(request: Request): Promise<AddonBodyResult> {
  const tooLarge = () =>
    NextResponse.json(
      {
        error: `Payload too large. Addon requests are limited to ${ADDON_LIMITS.maxBodyBytes} bytes.`,
      },
      { status: 413 },
    );

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > ADDON_LIMITS.maxBodyBytes) {
    return { response: tooLarge() };
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return { response: NextResponse.json({ error: "Could not read request body" }, { status: 400 }) };
  }
  if (Buffer.byteLength(text, "utf8") > ADDON_LIMITS.maxBodyBytes) {
    return { response: tooLarge() };
  }
  if (!text.trim()) {
    return { response: NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 }) };
  }
  try {
    return { body: JSON.parse(text) as unknown };
  } catch {
    return { response: NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 }) };
  }
}
