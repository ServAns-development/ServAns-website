import { NextResponse } from "next/server";
import { findUserById, getCurrentUser, isAdmin } from "@/lib/session";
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
  const target = await findUserById(id);
  if (!target) {
    return jsonError("User not found", 404);
  }
  // Owner accounts (ADMIN_EMAILS) gate finance and other company-level data.
  // Staff admins must not be able to take one over by resetting its password.
  if (target.owner && target.id !== user.id) {
    return jsonError("Only the instance owner can change this account's password", 403);
  }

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
  const passwordHash = await hashPassword(password);
  const result = await db.collection("users").updateOne(
    { id },
    {
      $set: {
        password_hash: passwordHash,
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
