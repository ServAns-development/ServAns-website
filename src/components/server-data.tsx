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
      {plugins.map((plugin) => (
        <div key={plugin.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
          <span className="truncate text-sm text-ink-100">{plugin.name}</span>
          <span className="shrink-0 font-mono text-[11px] text-ink-500">{plugin.version}</span>
        </div>
      ))}
    </div>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <div className="card grid min-h-[90px] place-items-center p-4 text-center text-xs text-ink-500">
      {text}
    </div>
  );
}
