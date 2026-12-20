import { requireAdmin } from "@/lib/session";
import { isOnline, listAllServers } from "@/lib/servers";
import { listAllNetworks } from "@/lib/networks";
import { timeAgo } from "@/lib/format";
import { AdminServersTable } from "@/components/admin-servers-table";
import { AdminNetworksTable } from "@/components/admin-networks-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Servers" };

export default async function AdminServersPage() {
  await requireAdmin();
  const [servers, networks] = await Promise.all([listAllServers(), listAllNetworks()]);
  const online = servers.filter(isOnline).length;
  const proxiesOnline = networks.filter(
    (network) => network.active && network.proxy_online,
  ).length;
  const paused = networks.filter((network) => !network.active).length;
  const linkedServers = networks.reduce((total, network) => total + network.server_count, 0);
  const networkPlayers = networks.reduce(
    (total, network) =>
      total + (network.active && network.proxy_online ? network.last_players ?? 0 : 0),
    0,
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Servers</h1>
        <p className="mt-1 text-sm text-ink-400">
          {servers.length} server{servers.length === 1 ? "" : "s"} · {online} online ·{" "}
          {networks.length} network{networks.length === 1 ? "" : "s"} across every account.
        </p>
      </div>

      <section id="networks" className="scroll-mt-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-ink-200">Networks</h2>
            <p className="mt-1 text-xs text-ink-500">
              {networks.length} network{networks.length === 1 ? "" : "s"} · {proxiesOnline} prox
              {proxiesOnline === 1 ? "y" : "ies"} online
              {paused > 0 ? ` · ${paused} paused` : ""} across every account.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Summary label="Networks" value={String(networks.length)} hint="across every account" />
          <Summary
            label="Proxies online"
            value={String(proxiesOnline)}
            hint={`${paused} paused on Free`}
          />
          <Summary
            label="Linked servers"
            value={String(linkedServers)}
            hint="backend servers joined by key"
          />
          <Summary
            label="Network players"
            value={networkPlayers.toLocaleString("en-US")}
            hint="reported by online proxies"
          />
        </div>

        <AdminNetworksTable
          networks={networks.map((network) => ({
            id: network.id,
            name: network.name,
            ownerName: network.owner_name,
            ownerEmail: network.owner_email,
            software: network.software,
            version: network.version,
            proxyName: network.proxy_name,
            keyPrefix: network.key_prefix,
            active: network.active,
            proxyOnline: network.proxy_online,
            serverCount: network.server_count,
            onlineServerCount: network.online_server_count,
            players: network.last_players ?? 0,
            lastSeen: timeAgo(network.last_seen_at),
          }))}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">All servers</h2>
        <AdminServersTable
          servers={servers.map((server) => ({
            id: server.id,
            name: server.name,
            ownerName: server.owner_name,
            ownerEmail: server.owner_email,
            online: isOnline(server),
            keyPrefix: server.key_prefix,
            lastSeen: timeAgo(server.last_seen_at),
          }))}
        />
      </section>
    </div>
  );
}

function Summary({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="card p-4">
      <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</p>
      <p className="metric-value mt-2.5">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}
