import { Clock, Layers, Search, Users } from "lucide-react";
import type { LagInsightReport, LagSuspect } from "@/lib/lag-insights";
import { formatInt } from "@/lib/format";

export function LagDetective({ report }: { report: LagInsightReport }) {
  const hours = Math.round(report.lookbackMs / (60 * 60 * 1000));

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-ink-500">
        Correlates TPS/MSPT drops with world entity and chunk spikes, player joins and the
        hour of day · {formatInt(report.sampleCount)} samples scanned · last {hours}h
      </p>

      {report.episodes.length === 0 ? (
        <div className="card flex items-start gap-3 p-4">
          <Search className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
          <div>
            <p className="text-sm text-ink-200">No sustained lag episodes found</p>
            <p className="mt-1 text-[11px] leading-5 text-ink-500">
              {report.sampleCount < 2
                ? "Not enough samples yet. Insights appear after the plugin has sent at least two samples."
                : report.worldHistory
                  ? `No TPS or MSPT drop crossed the threshold in the last ${hours} hours.`
                  : "No TPS or MSPT drop crossed the threshold. World-level correlation starts once the plugin sends samples with world snapshots."}
            </p>
          </div>
        </div>
      ) : (
        report.episodes.map((episode) => (
          <div key={episode.start} className="card p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
                <Clock className="h-3.5 w-3.5 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink-100">{episode.headline}</p>
                <p className="mt-1 text-[11px] leading-5 text-ink-500">{episode.detail}</p>

                {episode.suspect && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <WorldChip suspect={episode.suspect} />
                  </div>
                )}

                {!report.worldHistory && (
                  <p className="mt-2 text-[11px] leading-5 text-ink-500">
                    World history is not available for this sample, so the drop is reported
                    without entity or chunk correlation.
                  </p>
                )}
              </div>
            </div>
          </div>
        ))
      )}

      {report.episodes.length > 0 && !report.worldHistory && (
        <p className="px-1 text-[11px] leading-5 text-ink-500">
          Update the plugin and wait for the next sample to enable per-world entity, chunk
          and tick-time correlation.
        </p>
      )}
    </div>
  );
}

function WorldChip({ suspect }: { suspect: LagSuspect }) {
  const chips: string[] = [];

  if (suspect.entitiesAfter !== suspect.entitiesBefore) {
    chips.push(
      `entities ${formatInt(suspect.entitiesBefore)} → ${formatInt(suspect.entitiesAfter)}${
        suspect.entitiesPercent === null
          ? ""
          : ` (${signed(suspect.entitiesPercent)}%)`
      }`,
    );
  }
  if (suspect.chunksAfter !== suspect.chunksBefore) {
    chips.push(
      `chunks ${formatInt(suspect.chunksBefore)} → ${formatInt(suspect.chunksAfter)}${
        suspect.chunksPercent === null ? "" : ` (${signed(suspect.chunksPercent)}%)`
      }`,
    );
  }
  if (Math.abs(suspect.playersDelta) >= 1) {
    chips.push(
      `${signed(suspect.playersDelta, false)} player${Math.abs(suspect.playersDelta) === 1 ? "" : "s"}`,
    );
  }
  if (suspect.msptAfter !== null) {
    chips.push(`${suspect.msptAfter.toFixed(1)} ms world tick`);
  }

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line/[0.08] bg-overlay/[0.02] px-2.5 py-1.5">
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-200">
        {suspect.cause === "players" ? (
          <Users className="h-3 w-3 text-ink-400" />
        ) : (
          <Layers className="h-3 w-3 text-ink-400" />
        )}
        {suspect.world}
      </span>
      <span className="text-[11px] text-ink-500">{chips.join(" · ")}</span>
    </div>
  );
}

function signed(value: number, includePlus = true): string {
  const rounded = Math.round(value);
  if (rounded === 0) {
    return "0";
  }
  return `${rounded > 0 && includePlus ? "+" : ""}${rounded.toLocaleString("en-US")}`;
}
