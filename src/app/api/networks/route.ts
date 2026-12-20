import { NextResponse } from "next/server";
import {
  countNetworks,
  createNetwork,
  listAccessibleNetworks,
  NetworkLimitError,
  publicNetwork,
} from "@/lib/networks";
import { isNetworkActive } from "@/lib/network-membership";
import { getCurrentUser, isAdmin, isPremium, networkLimit } from "@/lib/session";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Networks are not available yet.", 403);
  }
  const networks = await listAccessibleNetworks(user);
  const active = await Promise.all(networks.map((network) => isNetworkActive(network)));
  return NextResponse.json({
    networks: networks.map((network, index) => publicNetwork(network, active[index])),
    count: networks.length,
    limit: isAdmin(user) || isPremium(user) ? null : networkLimit(user),
    admin: isAdmin(user),
    premium: isPremium(user),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Networks are not available yet.", 403);
  }
  const body = await readJson(request);
  const name =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).name === "string"
      ? ((body as Record<string, unknown>).name as string)
      : "";

  try {
    const created = await createNetwork(user, name);
    return NextResponse.json(
      {
        network: publicNetwork(created.network, true),
        key: created.key,
        count: await countNetworks(user.id),
        limit: isAdmin(user) || isPremium(user) ? null : networkLimit(user),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof NetworkLimitError) {
      return jsonError(
        "You have reached the free plan limit of 1 network. Delete it first or upgrade to Premium for unlimited networks.",
        403,
      );
    }
    throw error;
  }
}
