import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { isSubmissionStatus, updateSubmissionStatus } from "@/lib/applications";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await params;
  const body = await readJson(request);
  const status =
    body && typeof body === "object" ? (body as Record<string, unknown>).status : undefined;
  if (!isSubmissionStatus(status)) {
    return jsonError("Status must be 'pending' or 'rejected'");
  }

  const submission = await updateSubmissionStatus(id, status);
  if (!submission) {
    return jsonError("Application submission not found", 404);
  }
  return NextResponse.json({ ok: true, submission });
}
