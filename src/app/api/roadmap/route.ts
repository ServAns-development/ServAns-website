import { NextResponse } from "next/server";
import { readPublicRoadmap } from "@/lib/roadmap-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await readPublicRoadmap(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api] Could not load the public roadmap:", error);
    return NextResponse.json({ error: "Could not load the roadmap." }, { status: 500 });
  }
}
