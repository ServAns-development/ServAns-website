import Link from "next/link";
import { Activity, ArrowUpRight, Database, Server, Users } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getUsageHealth } from "@/lib/usage";
import { formatBytes, formatDateTime, formatInt, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Usage & health" };

function healthTone(ok: "good" | "warn" | "bad"): string {
  if (ok === "good") {
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
  }
  if (ok === "warn") {
    return "border-amber-500/20 bg-amber-500/10 text-amber-300";
  }
  return "border-red-500/20 bg-red-500/10 text-red-300";
}

export default async function AdminUsagePage() {
  await requireAdmin();
  const usage = await getUsageHealth();

  const maxDaily = Math.max(1, ...usage.samples.daily.map((day) => day.samples));
  const latestAge = usage.samples.latestAt ? Date.now() - usage.samples.latestAt : Infinity;
  const latestTone = latestAge < 10 * 60 * 1000 ? "good" : latestAge < 60 * 60 * 1000 ? "warn" : "bad";
  const ingestTone = usage.samples.lastHour > 0 ? "good" : usage.samples.last24h > 0 ? "warn" : "bad";
  const onlineTone =
    usage.servers.total === 0
      ? "warn"
      : usage.servers.online > 0
        ? "good"
        : usage.servers.stale > 0
          ? "bad"
          : "warn";

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Usage &amp; health</h1>
        <p className="mt-1 text-sm text-ink-400">
          Snapshot generated {formatDateTime(usage.generatedAt)} · database, ingest and account health
          for this instance.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Summary
          icon={Users}
          label="Accounts"
          value={formatInt(usage.users.total)}
          hint={`${formatInt(usage.users.new7d)} new this week · ${formatInt(usage.users.premiumActive)} premium`}
        />
        <Summary
          icon={Server}
          label="Servers"
          value={formatInt(usage.servers.total)}
          hint={`${formatInt(usage.servers.online)} online · ${formatInt(usage.servers.stale)} stale`}
        />
        <Summary
          icon={Activity}
          label="Samples"
          value={formatInt(usage.samples.total)}
          hint={`${formatInt(usage.samples.last24h)} in 24h · ${formatInt(usage.samples.lastHour)} in 1h`}
        />
        <Summary
          icon={Database}
          label="Database"
          value={formatBytes(usage.storage.dataSize)}
          hint={`${formatBytes(usage.storage.indexSize)} indexes · ${formatInt(usage.storage.objects)} docs`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-medium text-white">Samples ingested</h2>
            <p className="text-[11px] text-ink-500">Last 7 days</p>
          </div>

          <div className="mt-6 flex h-40 items-end gap-2">
            {usage.samples.daily.map((day) => {
              const height = day.samples === 0 ? 3 : Math.max(6, (day.samples / maxDaily) * 100);
              return (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="flex h-32 w-full items-end">
                    <div
                      className="w-full rounded-t bg-accent/70 transition-colors hover:bg-accent"
                      style={{ height: `${height}%` }}
                      title={`${day.samples.toLocaleString("en-US")} samples on ${day.label}`}
                    />
                  </div>
                  <span className="w-full truncate text-center text-[10px] text-ink-500">
                    {new Date(day.day).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 grid gap-3 border-t border-white/[0.06] pt-4 sm:grid-cols-3">
            <Metric label="Total stored" value={formatInt(usage.samples.total)} />
            <Metric label="Last 24 hours" value={formatInt(usage.samples.last24h)} />
            <Metric label="Last hour" value={formatInt(usage.samples.lastHour)} />
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-medium text-white">Health</h2>
          <div className="mt-4 space-y-2.5">
            <HealthRow
              label="Latest sample"
              value={usage.samples.latestAt ? timeAgo(usage.samples.latestAt) : "Never"}
              tone={latestTone}
            />
            <HealthRow
              label="Ingest (last hour)"
              value={usage.samples.lastHour > 0 ? `${formatInt(usage.samples.lastHour)} samples` : "No samples"}
              tone={ingestTone}
            />
            <HealthRow
              label="Servers online"
              value={`${formatInt(usage.servers.online)} of ${formatInt(usage.servers.total)}`}
              tone={onlineTone}
            />
            <HealthRow
              label="Stale servers"
              value={`${formatInt(usage.servers.stale)} · ${formatInt(usage.servers.neverSeen)} never seen`}
              tone={usage.servers.stale > 0 ? "warn" : "good"}
            />
          </div>

          <div className="mt-4 border-t border-white/[0.06] pt-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Growth</p>
              <p className="flex gap-3 text-[10px] text-ink-600">
                <span>7d</span>
                <span>30d</span>
              </p>
            </div>
            <dl className="mt-2 space-y-2">
              <GrowthRow label="New accounts" week={usage.users.new7d} month={usage.users.new30d} />
              <GrowthRow label="New servers" week={usage.servers.new7d} month={usage.servers.new30d} />
            </dl>
            <dl className="mt-3 space-y-2 border-t border-white/[0.06] pt-3">
              <StatRow label="Discord links" value={formatInt(usage.users.discord)} />
              <StatRow label="Premium / trials" value={`${formatInt(usage.users.premiumActive)} / ${formatInt(usage.users.trials)}`} />
            </dl>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-sm font-medium text-white">Storage detail</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <Metric label="Data size" value={formatBytes(usage.storage.dataSize)} />
            <Metric label="On disk" value={formatBytes(usage.storage.storageSize)} />
            <Metric label="Index size" value={formatBytes(usage.storage.indexSize)} />
            <Metric label="Documents" value={formatInt(usage.storage.objects)} />
            <Metric label="Collections" value={formatInt(usage.storage.collections)} />
            <Metric label="Generated" value={formatDateTime(usage.generatedAt)} />
          </dl>
          <p className="mt-4 text-[11px] leading-5 text-ink-500">
            Sizes come from MongoDB’s database stats and include indexes. Samples are pruned per server
            according to the retention setting, so this number should stay bounded.
          </p>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-white/[0.06] px-5 py-4">
            <h2 className="text-sm font-medium text-white">Busiest servers</h2>
            <p className="mt-1 text-[11px] text-ink-500">By samples ingested in the last 7 days.</p>
          </div>

          {usage.topServers.length === 0 ? (
            <div className="grid min-h-[120px] place-items-center p-6 text-center text-xs text-ink-500">
              No samples have been ingested in the last 7 days.
            </div>
          ) : (
            <div>
              {usage.topServers.map((server, index) => (
                <Link
                  key={server.id}
                  href={`/admin/servers/${server.id}`}
                  className={`flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.03] ${
                    index > 0 ? "border-t border-white/[0.05]" : ""
                  }`}
                >
                  <span className="w-5 shrink-0 font-mono text-[11px] text-ink-600">
                    {index + 1}.
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink-100">{server.name}</span>
                    <span className="block truncate text-[11px] text-ink-500">
                      {server.ownerName}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-ink-300">
                    {formatInt(server.samples)}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-600" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Summary({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Server;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-xs text-ink-400">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="metric-value mt-3 text-xl">{value}</p>
      <p className="mt-0.5 text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink-200">{value}</dd>
    </div>
  );
}

function HealthRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "good" | "warn" | "bad";
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-white/[0.06] bg-white/[0.02] px-3 py-2">
      <span className="text-xs text-ink-400">{label}</span>
      <span className={`badge ${healthTone(tone)}`}>{value}</span>
    </div>
  );
}

function GrowthRow({ label, week, month }: { label: string; week: number; month: number }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <dt className="text-ink-400">{label}</dt>
      <dd className="font-mono text-[11px] text-ink-300">
        {formatInt(week)} <span className="text-ink-600">/</span> {formatInt(month)}
      </dd>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <dt className="text-ink-400">{label}</dt>
      <dd className="font-mono text-[11px] text-ink-300">{value}</dd>
    </div>
  );
}
