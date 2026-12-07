import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getConnections } from "@/lib/connections";
import { submitApplication } from "@/lib/applications";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in to apply", 401);
  }
  const { id } = await params;
  const connections = await getConnections(user.id);
  if (!connections.discord) {
    return jsonError("Link your Discord account before applying", 403);
  }

  const body = await readJson(request);
  const answers =
    body && typeof body === "object" ? (body as Record<string, unknown>).answers : null;

  const result = await submitApplication({
    user,
    discord: connections.discord,
    applicationId: id,
    answers,
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, retryAt: result.retryAt },
      { status: result.status },
    );
  }

  return NextResponse.json({ ok: true, submission: result.submission });
}
