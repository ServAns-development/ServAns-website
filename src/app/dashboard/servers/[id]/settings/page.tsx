import { notFound } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { findUserById, isAdmin, isPremium, requireUser } from "@/lib/session";
import { getManagedServer } from "@/lib/servers";
import { ServerSectionHeader } from "@/components/server-section-header";
import { ServerSettingsForm } from "@/components/server-settings-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function ServerSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getManagedServer(id, user);
  if (!server) {
    notFound();
  }
  const owner = await findUserById(server.user_id);
  const premium = isAdmin(owner) || isPremium(owner);

  return (
    <div className="max-w-3xl space-y-6">
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Settings"
        description="These settings are stored on the dashboard and synced to the plugin. The plugin's local config only needs the dashboard URL and server key."
        icon={SlidersHorizontal}
        theme={server.settings.theme}
      />

      <ServerSettingsForm
        serverId={server.id}
        serverName={server.name}
        initialSettings={server.settings}
        premium={premium}
      />
    </div>
  );
}
