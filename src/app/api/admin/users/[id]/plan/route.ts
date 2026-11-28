import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { getDb } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";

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
  const plan =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).plan === "string"
      ? ((body as Record<string, unknown>).plan as string)
      : "";
  if (plan !== "free" && plan !== "premium") {
    return jsonError("Plan must be 'free' or 'premium'");
  }

  const db = await getDb();
  const result = await db.collection("users").updateOne({ id }, { $set: { plan } });
  if (result.matchedCount === 0) {
    return jsonError("User not found", 404);
  }
  return NextResponse.json({ ok: true, plan });
}
