import { notFound } from "next/navigation";
import { Puzzle } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerDetail, getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";
import { PluginsList } from "@/components/plugins-list";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plugins" };

export default async function ServerPluginsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "plugins")) {
    notFound();
  }

  const detail = await getServerDetail(id, "24h");

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={30} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Plugins"
        description={`${detail.plugins.length} plugin${detail.plugins.length === 1 ? "" : "s"} in the latest snapshot.`}
        icon={Puzzle}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <PluginsList plugins={detail.plugins} serverVersion={server.version ?? ""} />
    </div>
  );
}
