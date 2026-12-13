import Link from "next/link";
import { formatInt, formatNumber } from "@/lib/format";
import type { OnlinePlayerRecord, WorldRecord } from "@/lib/servers";

export function WorldsTable({ worlds }: { worlds: WorldRecord[] }) {
  if (worlds.length === 0) {
    return (
      <EmptyRow text="No world data yet. World stats may be disabled or this is a Folia server." />
    );
  }

  const showMspt = worlds.some((world) => world.mspt > 0);
  const grid = showMspt
    ? "grid-cols-[1.4fr_0.5fr_0.6fr_0.6fr_0.7fr]"
    : "grid-cols-[1.5fr_0.6fr_0.7fr_0.7fr]";

  return (
    <div className="card overflow-hidden">
      <div
        className={`grid ${grid} gap-3 border-b border-line/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500`}
      >
        <span>World</span>
        <span>Players</span>
        <span>Chunks</span>
        <span>Entities</span>
        {showMspt && <span>Tick time</span>}
      </div>
      {worlds.map((world, index) => (
        <div
          key={world.world}
          className={`grid ${grid} items-center gap-3 px-4 py-2.5 text-sm ${
            index > 0 ? "border-t border-line/[0.05]" : ""
          }`}
        >
          <span className="truncate text-ink-100">{world.world}</span>
          <span className="font-mono text-xs text-ink-300">{formatInt(world.players)}</span>
          <span className="font-mono text-xs text-ink-300">{formatInt(world.chunks)}</span>
          <span className="font-mono text-xs text-ink-300">{formatInt(world.entities)}</span>
          {showMspt && (
            <span className="font-mono text-xs text-ink-300">
              {world.mspt > 0 ? `${formatNumber(world.mspt, 1)} ms` : "—"}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

export function PlayersList({
  players,
  ipStorage = false,
  profileBase,
}: {
  players: OnlinePlayerRecord[];
  ipStorage?: boolean;
  /** When set, each player name links to `${profileBase}/${uuid}`. */
  profileBase?: string;
}) {
  if (players.length === 0) {
    return <EmptyRow text="Nobody is online right now." />;
  }

  const anyIp = players.some((player) => player.ip);

  return (
    <div className="space-y-2">
      <div className="card divide-y divide-line/[0.05] overflow-hidden">
        {players.map((player) => (
          <div key={player.uuid || player.name} className="flex items-center gap-3 px-4 py-2.5">
            <div className="grid h-6 w-6 place-items-center rounded bg-overlay/[0.07] text-[10px] font-semibold text-ink-200">
              {player.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              {profileBase && player.uuid ? (
                <Link
                  href={`${profileBase}/${player.uuid}`}
                  className="block truncate text-sm text-ink-100 hover:text-fg hover:underline"
                >
                  {player.name}
                </Link>
              ) : (
                <p className="truncate text-sm text-ink-100">{player.name}</p>
              )}
              <p className="truncate text-[11px] text-ink-500">
                {player.world}
                {player.ip && (
                  <>
                    {" · "}
                    <span className="font-mono text-ink-400">{player.ip}</span>
                  </>
                )}
              </p>
            </div>
            <span className="font-mono text-[11px] text-ink-400">{player.ping} ms</span>
          </div>
        ))}
      </div>
      {!anyIp && (
        <p className="px-1 text-[11px] leading-5 text-ink-500">
          {ipStorage
            ? "No IPs reported yet. Addresses appear once the plugin has loaded the updated setting and sends its next sample."
            : "IP storage is off. Turn on Store player IPs in this server's settings to collect addresses."}
        </p>
      )}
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
