import { History } from "lucide-react";
import type { RoadmapHistory } from "@/lib/roadmap";
import { ROADMAP_ACTION_META, formatRoadmapDate, formatRoadmapDateTime } from "./meta";

export function RoadmapChangelog({ history }: { history: RoadmapHistory[] }) {
  return (
    <section className="card overflow-hidden" aria-labelledby="roadmap-changelog-title">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/[0.07] px-4 py-3.5 sm:px-5">
        <div>
          <h2 id="roadmap-changelog-title" className="flex items-center gap-2 text-sm font-medium text-fg">
            <History className="h-4 w-4 text-ink-400" />
            Changelog
          </h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Recent roadmap activity, recorded automatically when a feature changes.
          </p>
        </div>
        <span className="badge">{history.length} events</span>
      </div>

      {history.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <History className="mx-auto h-5 w-5 text-ink-600" />
          <p className="mt-2 text-xs text-ink-400">No roadmap activity has been recorded yet.</p>
        </div>
      ) : (
        <ol className="divide-y divide-line/[0.05]">
          {history.map((entry) => {
            const meta = ROADMAP_ACTION_META[entry.action];
            const Icon = meta.icon;
            return (
              <li key={entry.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                <span
                  className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border ${meta.iconBox}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-5 text-ink-400">
                    <span className="font-medium text-ink-100">{meta.label(entry)}</span>
                    <span className="mx-1.5 text-ink-600">·</span>
                    <span className="text-ink-200">{entry.featureTitle}</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-600">
                    <time dateTime={entry.at} title={formatRoadmapDateTime(entry.at)}>
                      {formatRoadmapDate(entry.at)}
                    </time>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
