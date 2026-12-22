import { PersonalSettingsView } from "./settings-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function PersonalSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ discord?: string }>;
}) {
  return <PersonalSettingsView tab="design" searchParams={searchParams} />;
}
