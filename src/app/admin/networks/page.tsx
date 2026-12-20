import { requireAdmin } from "@/lib/session";
import { listAllNetworks } from "@/lib/networks";
import { timeAgo } from "@/lib/format";
import { AdminNetworksTable } from "@/components/admin-networks-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Networks" };

export default async function AdminNetworksPage() {
  await requireAdmin();
  const networks = await listAllNetworks();
  const proxiesOnline = networks.filter(
    (network) => network.active && network.proxy_online,
  ).length;
  const paused = networks.filter((network) => !network.active).length;
  const linkedServers = networks.reduce((total, network) => total + network.server_count, 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Networks</h1>
        <p className="mt-1 text-sm text-ink-400">
          {networks.length} network{networks.length === 1 ? "" : "s"} · {proxiesOnline} prox
          {proxiesOnline === 1 ? "y" : "ies"} online
          {paused > 0 ? ` · ${paused} paused` : ""} across every account.
        </p>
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
          value={networks
            .reduce(
              (total, network) =>
                total + (network.active && network.proxy_online ? network.last_players ?? 0 : 0),
              0,
            )
            .toLocaleString("en-US")}
          hint="reported by online proxies"
        />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">All networks</h2>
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
