import { ExternalLink, Puzzle } from "lucide-react";
import { formatInt } from "@/lib/format";
import type { OnlinePlayerRecord, PluginRecord, WorldRecord } from "@/lib/servers";

export function WorldsTable({ worlds }: { worlds: WorldRecord[] }) {
  if (worlds.length === 0) {
    return (
      <EmptyRow text="No world data yet. World stats may be disabled or this is a Folia server." />
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-[1.5fr_0.6fr_0.7fr_0.7fr] gap-3 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
        <span>World</span>
        <span>Players</span>
        <span>Chunks</span>
        <span>Entities</span>
      </div>
      {worlds.map((world, index) => (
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
  );
}

export function PlayersList({ players }: { players: OnlinePlayerRecord[] }) {
  if (players.length === 0) {
    return <EmptyRow text="Nobody is online right now." />;
  }

  return (
    <div className="card divide-y divide-white/[0.05] overflow-hidden">
      {players.map((player) => (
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
  );
}

export function PluginsList({ plugins }: { plugins: PluginRecord[] }) {
  if (plugins.length === 0) {
    return <EmptyRow text="No plugin snapshot yet. Plugin scanning may be disabled." />;
  }

  return (
    <div className="card divide-y divide-white/[0.05] overflow-hidden">
      {plugins.map((plugin) => {
        const website = safeWebsite(plugin.website);
        return (
          <div key={plugin.name} className="flex items-start gap-3 px-4 py-3.5">
            <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04]">
              <Puzzle className="h-3.5 w-3.5 text-ink-300" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-ink-100">{plugin.name}</p>
                <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-ink-400">
                  v{plugin.version}
                </span>
              </div>
              {plugin.author && <p className="mt-1 text-xs text-ink-400">by {plugin.author}</p>}
              {plugin.description && (
                <p className="mt-1 text-xs leading-5 text-ink-500">{plugin.description}</p>
              )}
              {website && (
                <a
                  href={website}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex max-w-full items-center gap-1 text-[11px] text-accent hover:text-white hover:underline"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span className="truncate">{plugin.website}</span>
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function safeWebsite(value: string): string | null {
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <div className="card grid min-h-[90px] place-items-center p-4 text-center text-xs text-ink-500">
      {text}
    </div>
  );
}
