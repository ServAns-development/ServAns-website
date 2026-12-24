"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Loader2, Settings, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { SearchField } from "./search-field";

export type AdminNetworkTableRow = {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  software: string | null;
  version: string | null;
  proxyName: string | null;
  keyPrefix: string;
  active: boolean;
  proxyOnline: boolean;
  serverCount: number;
  onlineServerCount: number;
  players: number;
  lastSeen: string;
};

export function AdminNetworksTable({ networks }: { networks: AdminNetworkTableRow[] }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalized) {
      return networks;
    }
    return networks.filter((network) =>
      `${network.name} ${network.ownerName} ${network.ownerEmail} ${network.keyPrefix} ${
        network.software ?? ""
      } ${network.version ?? ""} ${network.proxyName ?? ""} ${
        !network.active ? "paused" : network.proxyOnline ? "proxy online" : "proxy offline"
      }`
        .toLowerCase()
        .includes(normalized),
    );
  }, [networks, normalized]);

  if (networks.length === 0) {
    return (
      <div className="card grid min-h-[100px] place-items-center p-6 text-center text-xs text-ink-500">
        No networks have been created yet. Accounts can create one from the dashboard with Create
        &rarr; Network.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-ink-500">
          {normalized
            ? `${filtered.length} of ${networks.length} networks`
            : `${networks.length} network${networks.length === 1 ? "" : "s"}`}
        </p>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search networks, proxies or owners…"
          label="Search networks"
          className="w-full sm:w-64"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[1.5fr_1.2fr_0.8fr_0.65fr_0.55fr_0.8fr_86px] gap-4 border-b border-line/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
          <span>Network</span>
          <span>Owner</span>
          <span>Proxy</span>
          <span>Servers</span>
          <span>Players</span>
          <span>Last seen</span>
          <span />
        </div>
        {filtered.length === 0 ? (
          <div className="grid min-h-[110px] place-items-center px-4 py-8 text-center">
            <div>
              <p className="text-sm text-ink-300">No networks match your search.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-2 text-xs text-accent hover:text-fg hover:underline"
              >
                Clear search
              </button>
            </div>
          </div>
        ) : (
          filtered.map((network, index) => (
            <div
              key={network.id}
              className={`grid gap-2 px-4 py-3 md:grid-cols-[1.5fr_1.2fr_0.8fr_0.65fr_0.55fr_0.8fr_86px] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-line/[0.05]" : ""
              }`}
            >
              <div className="min-w-0">
                <Link
                  href={`/dashboard/networks/${network.id}`}
                  className="flex min-w-0 items-center gap-1.5 text-sm text-ink-100 hover:text-fg"
                >
                  <span className="truncate">{network.name}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0 text-ink-600" />
                </Link>
                <p className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[11px] text-ink-500">
                  <span className="font-mono">{network.keyPrefix}…</span>
                  <span className="text-ink-600">·</span>
                  <span className="truncate">
                    {network.software
                      ? `${network.software}${network.version ? ` ${network.version}` : ""}`
                      : "Waiting for proxy"}
                    {network.proxyName ? ` · ${network.proxyName}` : ""}
                  </span>
                </p>
              </div>
              <span
                title={network.ownerName}
                className="truncate font-mono text-[11px] text-ink-400"
              >
                {network.ownerEmail}
              </span>
              <span className="flex items-center gap-1.5 text-xs text-ink-300">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    !network.active
                      ? "bg-amber-400"
                      : network.proxyOnline
                        ? "bg-emerald-400"
                        : "bg-ink-500"
                  }`}
                />
                {!network.active ? "Paused" : network.proxyOnline ? "Online" : "Offline"}
              </span>
              <span className="font-mono text-xs text-ink-300">
                {network.onlineServerCount}
                <span className="text-ink-500">/{network.serverCount}</span>
              </span>
              <span className="font-mono text-xs text-ink-300">
                {network.proxyOnline && network.active
                  ? network.players.toLocaleString("en-US")
                  : "—"}
              </span>
              <span className="text-xs text-ink-500">{network.lastSeen}</span>
              <div className="flex items-center justify-end gap-1">
                <Link
                  href={`/admin/networks/${network.id}`}
                  className="grid h-7 w-7 place-items-center rounded-md text-ink-500 transition-colors hover:bg-overlay/5 hover:text-fg"
                  title={`Manage ${network.name}`}
                  aria-label={`Manage ${network.name}`}
                >
                  <Settings className="h-3.5 w-3.5" />
                </Link>
                <DeleteNetworkButton networkId={network.id} networkName={network.name} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function DeleteNetworkButton({
  networkId,
  networkName,
}: {
  networkId: string;
  networkName: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function remove() {
    if (
      !window.confirm(
        `Delete "${networkName}"? Member servers are unlinked, but their own analytics history is kept.`,
      )
    ) {
      return;
    }
    setLoading(true);
    await fetch(`/api/networks/${networkId}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={loading}
      className="btn-ghost h-7 w-7 p-0 text-ink-500 hover:text-red-300"
      title="Delete network"
      aria-label={`Delete ${networkName}`}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
    </button>
  );
}
