import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerDetail, getServerForUser, isRange, type RangeKey } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { AutoRefresh } from "@/components/auto-refresh";
import { HistoryChart } from "@/components/history-chart";
import { ServerSectionHeader } from "@/components/server-section-header";

export const dynamic = "force-dynamic";
export const metadata = { title: "History" };

const RANGES: Array<{ key: RangeKey; label: string }> = [
  { key: "1h", label: "1h" },
  { key: "24h", label: "24h" },
  { key: "7d", label: "7d" },
];

export default async function ServerHistoryPage({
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
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "history")) {
    notFound();
  }

  const detail = await getServerDetail(id, range);
  const selected = RANGES.find((option) => option.key === range)?.label ?? range;

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={30} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="History"
        description={`${detail.sampleCount.toLocaleString("en-US")} samples stored · ${selected} window`}
        icon={Activity}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <div className="flex justify-end">
        <div className="flex rounded-md border border-white/10 bg-ink-900 p-0.5">
          {RANGES.map((option) => (
            <Link
              key={option.key}
              href={`/dashboard/servers/${server.id}/history?range=${option.key}`}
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
        <HistoryChart data={detail.history} metric="cpu" range={range} />
        <HistoryChart data={detail.history} metric="disk" range={range} />
      </div>
    </div>
  );
}
