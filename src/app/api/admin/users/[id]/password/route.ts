import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { getDb } from "@/lib/db";
import { createSessionToken, hashPassword } from "@/lib/auth";
import { jsonError, readJson, setAccountsCookie, withSessionToken } from "@/lib/http";
import { mergeAccountTokens, readAccountCookie } from "@/lib/accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await params;
  const body = await readJson(request);
  const password =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).password === "string"
      ? ((body as Record<string, unknown>).password as string)
      : "";

  if (password.length < 8) {
    return jsonError("Password must be at least 8 characters");
  }
  if (password.length > 200) {
    return jsonError("Password is too long");
  }

  const db = await getDb();
  const changedAt = Date.now();
  const result = await db.collection("users").updateOne(
    { id },
    {
      $set: {
        password_hash: hashPassword(password),
        password_changed_at: changedAt,
      },
    },
  );
  if (result.matchedCount === 0) {
    return jsonError("User not found", 404);
  }

  const response = NextResponse.json({ ok: true });
  // Resetting your own password should not immediately sign this browser out.
  if (id === user.id) {
    const token = createSessionToken(id, changedAt);
    withSessionToken(response, token);
    const { sessionToken, tokens } = await readAccountCookie();
    return setAccountsCookie(response, mergeAccountTokens(token, sessionToken, tokens));
  }
  return response;
}
