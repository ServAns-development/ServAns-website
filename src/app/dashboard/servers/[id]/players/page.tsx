import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerDetail, getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { formatInt, formatNumber } from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";
import { PlayersList } from "@/components/server-data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Players" };

export default async function ServerPlayersPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "players")) {
    notFound();
  }

  const detail = await getServerDetail(id, "24h");
  const showIp = Boolean(access?.isOwner || access?.isAdmin);
  const ipStorage = server.settings.privacy.storeIps;
  // Shares never receive IPs, even in the serialized page payload.
  const players = showIp
    ? detail.players
    : detail.players.map((player) => ({ ...player, ip: null }));
  const worlds = new Set(players.map((player) => player.world)).size;
  const averagePing = players.length
    ? players.reduce((total, player) => total + player.ping, 0) / players.length
    : null;

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={30} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Players"
        description="Everyone currently connected, their reported ping and IP when IP storage is enabled."
        icon={Users}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Summary label="Online" value={formatInt(players.length)} />
        <Summary label="Worlds" value={formatInt(worlds)} />
        <Summary label="Avg ping" value={averagePing === null ? "—" : `${formatNumber(averagePing, 0)} ms`} />
      </div>

      <PlayersList players={players} showIp={showIp} ipStorage={ipStorage} />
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
