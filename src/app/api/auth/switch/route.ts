import { NextResponse } from "next/server";
import { findAccountToken, readAccountCookie } from "@/lib/accounts";
import { jsonError, readJson, setAccountsCookie, withSessionToken } from "@/lib/http";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return jsonError("Sign in required", 401);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const userId = typeof input.userId === "string" ? input.userId : "";
  if (!userId) {
    return jsonError("Choose an account to switch to");
  }

  if (userId === current.id) {
    return NextResponse.json({ ok: true });
  }

  const { tokens } = await readAccountCookie();
  const token = await findAccountToken(userId, tokens);
  if (!token) {
    return jsonError("That account session has expired. Add it again to switch.", 404);
  }

  const response = NextResponse.json({ ok: true });
  withSessionToken(response, token);
  return setAccountsCookie(response, [token, ...tokens.filter((entry) => entry !== token)]);
}
