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
  const input = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const plan = typeof input.plan === "string" ? input.plan : "";
  if (plan !== "free" && plan !== "premium") {
    return jsonError("Plan must be 'free' or 'premium'");
  }

  const rawDays = input.days;
  let days = 0;
  if (rawDays !== undefined && rawDays !== null) {
    if (
      typeof rawDays !== "number" ||
      !Number.isInteger(rawDays) ||
      rawDays < 1 ||
      rawDays > 365
    ) {
      return jsonError("Trial length must be a whole number between 1 and 365 days");
    }
    if (plan !== "premium") {
      return jsonError("A trial must use the premium plan");
    }
    days = rawDays;
  }

  const db = await getDb();
  const premiumUntil = days > 0 ? Date.now() + days * 24 * 60 * 60 * 1000 : 0;
  const update =
    days > 0
      ? { $set: { plan: "premium", premium_until: premiumUntil } }
      : { $set: { plan }, $unset: { premium_until: "" } };

  const result = await db.collection("users").updateOne({ id }, update);
  if (result.matchedCount === 0) {
    return jsonError("User not found", 404);
  }
  return NextResponse.json({ ok: true, plan, premium_until: premiumUntil });
}
