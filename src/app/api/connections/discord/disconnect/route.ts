import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { removeDiscordConnection } from "@/lib/connections";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in required", 401);
  }
  await removeDiscordConnection(user.id);
  return NextResponse.json({ ok: true });
}
