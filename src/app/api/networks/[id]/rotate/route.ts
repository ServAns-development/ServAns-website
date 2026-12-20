import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin, isPremium } from "@/lib/session";
import { getNetworkForUser, rotateNetworkKey } from "@/lib/networks";
import { isNetworkActive } from "@/lib/network-membership";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Networks are not available yet.", 403);
  }
  const { id } = await params;
  const network = await getNetworkForUser(id, user);
  if (!network) {
    return jsonError("Network not found", 404);
  }
  if (!(await isNetworkActive(network)) && !isPremium(user) && user.role !== "admin") {
    return jsonError(
      "This network is paused on the Free plan. Upgrade to Premium to rotate its key.",
      403,
    );
  }
  const rotated = await rotateNetworkKey(id, user);
  if (!rotated) {
    return jsonError("Network not found", 404);
  }
  return NextResponse.json({ ok: true, key: rotated.key, keyPrefix: rotated.network.key_prefix });
}
