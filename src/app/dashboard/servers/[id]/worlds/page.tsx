import { notFound } from "next/navigation";
import { Layers } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerDetail, getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { formatInt } from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";
import { WorldsTable } from "@/components/server-data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Worlds" };

export default async function ServerWorldsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "worlds")) {
    notFound();
  }

  const detail = await getServerDetail(id, "24h");
  const totals = detail.worlds.reduce(
    (sum, world) => ({
      players: sum.players + world.players,
      chunks: sum.chunks + world.chunks,
      entities: sum.entities + world.entities,
    }),
    { players: 0, chunks: 0, entities: 0 },
  );

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={30} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Worlds"
        description="Loaded worlds and what is currently inside them."
        icon={Layers}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Summary label="Worlds" value={formatInt(detail.worlds.length)} />
        <Summary label="Players" value={formatInt(totals.players)} />
        <Summary label="Chunks" value={formatInt(totals.chunks)} />
        <Summary label="Entities" value={formatInt(totals.entities)} />
      </div>

      <WorldsTable worlds={detail.worlds} />
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-[10px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="metric-value mt-2.5">{value}</p>
    </div>
  );
}
