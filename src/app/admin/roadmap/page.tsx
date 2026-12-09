import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { readAdminRoadmap } from "@/lib/roadmap-store";
import { RoadmapAdmin } from "@/components/roadmap/roadmap-admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Roadmap",
  description: "Create and manage the ServAns public roadmap.",
};

export default async function RoadmapAdminPage() {
  await requireAdmin();
  const { entries } = await readAdminRoadmap();

  return <RoadmapAdmin initialEntries={entries} />;
}
