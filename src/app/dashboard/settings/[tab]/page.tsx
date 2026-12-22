import { notFound } from "next/navigation";
import { isSettingsTab } from "@/lib/settings-tabs";
import { PersonalSettingsView } from "../settings-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function PersonalSettingsTabPage({
  params,
  searchParams,
}: {
  params: Promise<{ tab: string }>;
  searchParams: Promise<{ discord?: string }>;
}) {
  const { tab } = await params;
  if (!isSettingsTab(tab)) {
    notFound();
  }
  return <PersonalSettingsView tab={tab} searchParams={searchParams} />;
}
