import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Clock,
  Cpu,
  Gauge,
  HardDrive,
  KeyRound,
  Layers,
  LayoutGrid,
  Puzzle,
  Users,
  Wifi,
} from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerDetail, getServerForUser, isOnline, isRange, type HistoryPoint, type RangeKey } from "@/lib/servers";
import { formatBytes, formatDateTime, formatInt, formatNumber, formatUptime, timeAgo } from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { HistoryChart } from "@/components/history-chart";
import { ServerActions } from "@/components/server-actions";
import { getAppUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

const RANGES: Array<{ key: RangeKey; label: string }> = [
  { key: "1h", label: "1h" },
  { key: "24h", label: "24h" },
  { key: "7d", label: "7d" },
];

export default async function ServerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const range: RangeKey = isRange(query.range) ? query.range : "24h";
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }

  const detail = await getServerDetail(id, range);
  const appUrl = await getAppUrl();
  const onlineNow = isOnline(server);
  const hasData = Boolean(server.last_seen_at);
  const ramPercent =
    server.last_ram_used && server.last_ram_max
      ? Math.min(100, (server.last_ram_used / server.last_ram_max) * 100)
      : null;

  return (
    <div className="space-y-8">
      <AutoRefresh seconds={30} />

      <div>
        <Link
          href="/dashboard/servers"
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Servers
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  onlineNow ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" : "bg-ink-500"
                }`}
              />
              <h1 className="text-2xl font-semibold tracking-tight text-white">{server.name}</h1>
              <span className="badge">{onlineNow ? "Online" : "Offline"}</span>
            </div>
            <p className="mt-2 text-sm text-ink-400">
              {server.software ?? "Waiting for plugin"}
              {server.version ? ` ${server.version}` : ""}
              <span className="mx-2 text-ink-600">·</span>
              {onlineNow ? `Up ${formatUptime(server.last_uptime)}` : `Last seen ${timeAgo(server.last_seen_at)}`}
              <span className="mx-2 text-ink-600">·</span>
              <span className="font-mono text-xs">{server.key_prefix}…</span>
            </p>
          </div>
          <ServerActions serverId={server.id} serverName={server.name} appUrl={appUrl} />
        </div>
      </div>

      {!hasData ? (
        <div className="card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04]">
              <Wifi className="h-5 w-5 text-white" />
            </div>
            <div className="max-w-2xl">
              <h2 className="text-lg font-semibold tracking-tight text-white">Waiting for the first sample</h2>
              <p className="mt-2 text-sm leading-6 text-ink-400">
                Add the key below to <code className="kbd">plugins/ServAns/config.yml</code> and restart the
                server. Collection, retention and privacy settings live on this server&apos;s settings page
                and sync automatically.
              </p>
              <pre className="code-block mt-4 whitespace-pre">{`cloud:\n  enabled: true\n  url: '${appUrl}'\n  key: '${server.key_prefix}…'`}</pre>
              <p className="mt-3 text-xs text-ink-500">
                Lost the full key? Use <span className="text-ink-300">Rotate key</span> above to generate a new
                one. Only its hash is stored on the dashboard.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <Metric
              icon={Users}
              label="Players"
              value={formatInt(server.last_players)}
              hint={server.max_players ? `of ${formatInt(server.max_players)}` : "online"}
            />
            <Metric
              icon={Gauge}
              label="TPS"
              value={formatNumber(server.last_tps1, 2)}
              hint={`${formatNumber(server.last_tps5, 2)} / ${formatNumber(server.last_tps15, 2)}`}
              warn={(server.last_tps1 ?? 20) < 19}
            />
            <Metric icon={Activity} label="MSPT" value={formatNumber(server.last_mspt, 1)} hint="avg tick" />
            <Metric
              icon={HardDrive}
              label="Memory"
              value={ramPercent === null ? "—" : `${formatNumber(ramPercent, 0)}%`}
              hint={`${formatBytes(server.last_ram_used)} / ${formatBytes(server.last_ram_max)}`}
            />
            <Metric
              icon={Cpu}
              label="CPU"
              value={server.last_cpu === null ? "—" : `${formatNumber(server.last_cpu, 0)}%`}
              hint="process load"
            />
            <Metric icon={Clock} label="Uptime" value={formatUptime(server.last_uptime)} hint="since last boot" />
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-ink-200">History</h2>
                <p className="text-xs text-ink-500">
                  {detail.sampleCount.toLocaleString("en-US")} samples stored · {RANGES.find((r) => r.key === range)?.label} window
                </p>
              </div>
              <div className="flex rounded-md border border-white/10 bg-ink-900 p-0.5">
                {RANGES.map((option) => (
                  <Link
                    key={option.key}
                    href={`/dashboard/servers/${server.id}?range=${option.key}`}
                    className={`rounded px-2.5 py-1 text-xs transition-colors ${
                      option.key === range ? "bg-white text-black" : "text-ink-400 hover:text-white"
                    }`}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <HistoryChart data={detail.history} metric="players" range={range} />
              <HistoryChart data={detail.history} metric="tps" range={range} />
              <HistoryChart data={detail.history} metric="mspt" range={range} />
              <HistoryChart data={detail.history} metric="ram" range={range} />
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-ink-400" />
                <h2 className="text-sm font-medium text-ink-200">Worlds</h2>
                <span className="text-xs text-ink-500">{detail.worlds.length}</span>
              </div>
              {detail.worlds.length === 0 ? (
                <EmptyRow text="No world data yet. World stats may be disabled or this is a Folia server." />
              ) : (
                <div className="card overflow-hidden">
                  <div className="grid grid-cols-[1.5fr_0.6fr_0.7fr_0.7fr] gap-3 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
                    <span>World</span>
                    <span>Players</span>
                    <span>Chunks</span>
                    <span>Entities</span>
                  </div>
                  {detail.worlds.map((world, index) => (
                    <div
                      key={world.world}
                      className={`grid grid-cols-[1.5fr_0.6fr_0.7fr_0.7fr] items-center gap-3 px-4 py-2.5 text-sm ${
                        index > 0 ? "border-t border-white/[0.05]" : ""
                      }`}
                    >
                      <span className="truncate text-ink-100">{world.world}</span>
                      <span className="font-mono text-xs text-ink-300">{formatInt(world.players)}</span>
                      <span className="font-mono text-xs text-ink-300">{formatInt(world.chunks)}</span>
                      <span className="font-mono text-xs text-ink-300">{formatInt(world.entities)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 flex items-center gap-2">
                <Users className="h-4 w-4 text-ink-400" />
                <h2 className="text-sm font-medium text-ink-200">Online players</h2>
                <span className="text-xs text-ink-500">{detail.players.length}</span>
              </div>
              {detail.players.length === 0 ? (
                <EmptyRow text="Nobody is online right now." />
              ) : (
                <div className="card divide-y divide-white/[0.05] overflow-hidden">
                  {detail.players.map((player) => (
                    <div key={player.uuid || player.name} className="flex items-center gap-3 px-4 py-2.5">
                      <div className="grid h-6 w-6 place-items-center rounded bg-white/[0.07] text-[10px] font-semibold text-ink-200">
                        {player.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink-100">{player.name}</p>
                        <p className="truncate text-[11px] text-ink-500">{player.world}</p>
                      </div>
                      <span className="font-mono text-[11px] text-ink-400">{player.ping} ms</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Puzzle className="h-4 w-4 text-ink-400" />
                <h2 className="text-sm font-medium text-ink-200">Plugins</h2>
                <span className="text-xs text-ink-500">{detail.plugins.length}</span>
              </div>
              {detail.plugins.length === 0 ? (
                <EmptyRow text="No plugin snapshot yet. Plugin scanning may be disabled." />
              ) : (
                <div className="card max-h-[420px] divide-y divide-white/[0.05] overflow-y-auto">
                  {detail.plugins.map((plugin) => (
                    <div key={plugin.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="truncate text-sm text-ink-100">{plugin.name}</span>
                      <span className="shrink-0 font-mono text-[11px] text-ink-500">{plugin.version}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-ink-400" />
                <h2 className="text-sm font-medium text-ink-200">Connection</h2>
              </div>
              <div className="card p-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-400">Ingest endpoint</span>
                  <span className="truncate font-mono text-xs text-ink-200">{appUrl}/api/ingest</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                  <span className="text-ink-400">Key</span>
                  <span className="font-mono text-xs text-ink-200">{server.key_prefix}…</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                  <span className="text-ink-400">Created</span>
                  <span className="text-xs text-ink-200">{formatDateTime(server.created_at)}</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                  <span className="text-ink-400">Last sample</span>
                  <span className="text-xs text-ink-200">{timeAgo(server.last_seen_at)}</span>
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
  warn = false,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  hint: string;
  warn?: boolean;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-500">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className={`metric-value mt-2.5 ${warn ? "text-amber-300" : ""}`}>{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return (
    <div className="card grid min-h-[90px] place-items-center p-4 text-center text-xs text-ink-500">{text}</div>
  );
}
