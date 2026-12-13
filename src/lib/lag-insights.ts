import { getDb } from "./db";

const LOOKBACK_MS = 24 * 60 * 60 * 1000;
const PRE_MS = 10 * 60 * 1000;
const JOIN_WINDOW_MS = 10 * 60 * 1000;
const MSPT_LAG_THRESHOLD = 45;
const MIN_EPISODE_SAMPLES = 2;
const MIN_EPISODE_MS = 60_000;
const MAX_EPISODES = 3;
const MAX_SAMPLES = 12_000;

export type LagCause = "entities" | "chunks" | "players";

export type LagSuspect = {
  cause: LagCause;
  world: string;
  entitiesBefore: number;
  entitiesAfter: number;
  entitiesPercent: number | null;
  chunksBefore: number;
  chunksAfter: number;
  chunksPercent: number | null;
  playersBefore: number;
  playersAfter: number;
  playersDelta: number;
  msptAfter: number | null;
};

export type LagEpisode = {
  start: number;
  end: number;
  durationMs: number;
  sampleCount: number;
  worstTps: number;
  averageTps: number;
  worstMspt: number;
  averageMspt: number;
  hourUtc: number;
  /** Average TPS for the same UTC hour earlier in the window, when available. */
  hourBaselineTps: number | null;
  headline: string;
  detail: string;
  joinsBefore: number;
  joinsDuring: number;
  minutesAfterJoin: number | null;
  inGameTime: number | null;
  suspect: LagSuspect | null;
  severity: number;
};

export type LagInsightReport = {
  generatedAt: number;
  lookbackMs: number;
  sampleCount: number;
  worldHistory: boolean;
  episodes: LagEpisode[];
};

type WorldPoint = {
  world: string;
  chunks: number;
  entities: number;
  players: number;
  mspt: number;
  time: number;
};

type SamplePoint = {
  ts: number;
  tps1: number;
  mspt: number;
  players: number;
  joins: number;
  worlds: WorldPoint[];
};

type WorldTotals = {
  entities: { sum: number; count: number; max: number };
  chunks: { sum: number; count: number; max: number };
  players: { sum: number; count: number; max: number };
  mspt: { sum: number; count: number; max: number };
  time: number | null;
};

/**
 * Finds TPS/MSPT drops in the recent raw history and correlates each one with
 * world entity/chunk growth, player joins and the hour of day.
 *
 * Samples store a compact per-world snapshot. Older samples from before that
 * field existed still produce drop insights but without world correlation.
 */
export async function getLagInsights(
  serverId: string,
  options: { tpsThreshold?: number; lookbackMs?: number } = {},
): Promise<LagInsightReport> {
  const now = Date.now();
  const lookbackMs = options.lookbackMs ?? LOOKBACK_MS;
  const tpsThreshold = clamp(options.tpsThreshold ?? 19, 1, 20);
  const since = now - lookbackMs;
  const db = await getDb();

  const rows = await db
    .collection("samples")
    .find(
      { server_id: serverId, ts: { $gte: since } },
      {
        projection: {
          _id: 0,
          ts: 1,
          tps1: 1,
          mspt: 1,
          players: 1,
          joins: 1,
          worlds: 1,
        },
      },
    )
    .sort({ ts: 1 })
    .limit(MAX_SAMPLES)
    .toArray();

  const samples: SamplePoint[] = rows
    .map((row) => ({
      ts: finite(row.ts),
      tps1: clamp(finite(row.tps1, 20), 0, 20),
      mspt: Math.max(0, finite(row.mspt)),
      players: Math.max(0, finite(row.players)),
      joins: Math.max(0, finite(row.joins)),
      worlds: parseWorlds(row.worlds),
    }))
    .filter((sample) => sample.ts > 0 && Number.isFinite(sample.tps1));

  const worldHistory = samples.some((sample) => sample.worlds.length > 0);
  const rawEpisodes = detectEpisodes(samples, tpsThreshold);
  // Only pay for the hour-of-day baseline query when a drop actually needs a
  // cause. Prior days are used so the current incident cannot lower its own
  // baseline.
  const episodeHours = new Set(
    rawEpisodes.map((episode) => new Date(episode.start).getUTCHours()),
  );
  const hourBaselines =
    episodeHours.size > 0
      ? await hourBaselineAverages(serverId, episodeHours, since)
      : new Map<number, number>();
  const episodes = rawEpisodes
    .map((episode) => describeEpisode(episode, samples, hourBaselines))
    .sort((a, b) => b.start - a.start)
    .slice(0, MAX_EPISODES);

  return {
    generatedAt: now,
    lookbackMs,
    sampleCount: samples.length,
    worldHistory,
    episodes,
  };
}

type RawEpisode = { points: SamplePoint[]; start: number; end: number };

function detectEpisodes(samples: SamplePoint[], tpsThreshold: number): RawEpisode[] {
  if (samples.length < MIN_EPISODE_SAMPLES) {
    return [];
  }
  const gapLimit = episodeGapLimit(samples);
  const episodes: RawEpisode[] = [];
  let current: SamplePoint[] = [];
  let healthyRun = 0;

  const close = () => {
    if (current.length > 0) {
      const start = current[0].ts;
      const end = current[current.length - 1].ts;
      const worstTps = Math.min(...current.map((point) => point.tps1));
      if (
        current.length >= MIN_EPISODE_SAMPLES &&
        (end - start >= MIN_EPISODE_MS || worstTps < 12)
      ) {
        episodes.push({ points: current, start, end });
      }
    }
    current = [];
    healthyRun = 0;
  };

  for (const sample of samples) {
    const lagging = sample.tps1 < tpsThreshold || sample.mspt >= MSPT_LAG_THRESHOLD;

    if (current.length > 0 && sample.ts - current[current.length - 1].ts > gapLimit) {
      close();
    }

    if (lagging) {
      current.push(sample);
      healthyRun = 0;
      continue;
    }

    if (current.length > 0) {
      healthyRun += 1;
      // Allow one noisy healthy sample inside a drop, but end the episode
      // after two in a row so separate incidents stay separate.
      if (healthyRun >= 2) {
        close();
      }
    }
  }
  close();
  return episodes;
}

/** Samples arrive at the configured interval; use the observed spacing to group them. */
function episodeGapLimit(samples: SamplePoint[]): number {
  if (samples.length < 3) {
    return 5 * 60_000;
  }
  const gaps: number[] = [];
  for (let index = 1; index < samples.length; index += 1) {
    const gap = samples[index].ts - samples[index - 1].ts;
    if (gap > 0 && gap < 60 * 60_000) {
      gaps.push(gap);
    }
  }
  if (gaps.length === 0) {
    return 5 * 60_000;
  }
  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  return clamp(median * 3, 2 * 60_000, 10 * 60_000);
}

function describeEpisode(
  episode: RawEpisode,
  samples: SamplePoint[],
  hourBaselines: Map<number, number>,
): LagEpisode {
  const points = episode.points;
  const previous = samples.filter(
    (sample) => sample.ts >= episode.start - PRE_MS && sample.ts < episode.start,
  );
  const during = samples.filter(
    (sample) => sample.ts >= episode.start && sample.ts <= episode.end,
  );
  const joinWindow = samples.filter(
    (sample) =>
      sample.ts >= episode.start - JOIN_WINDOW_MS && sample.ts < episode.start,
  );
  const joinsBefore = joinWindow.reduce((total, sample) => total + sample.joins, 0);
  const joinsDuring = during.reduce((total, sample) => total + sample.joins, 0);
  const firstJoin = joinWindow.find((sample) => sample.joins > 0);
  const minutesAfterJoin = firstJoin
    ? Math.max(0, Math.round((episode.start - firstJoin.ts) / 60_000))
    : null;

  const suspect = compareWorlds(previous, during);
  const joinWorld = playerJoinWorld(previous, during) ?? suspect?.world ?? null;

  const tpsValues = points.map((point) => point.tps1);
  const msptValues = points.map((point) => point.mspt);
  const averageTps = average(tpsValues);
  const worstTps = Math.min(...tpsValues);
  const averageMspt = average(msptValues);
  const worstMspt = Math.max(...msptValues);
  const durationMs = Math.max(0, episode.end - episode.start);
  const hourUtc = new Date(episode.start).getUTCHours();
  const hourBaseline = hourBaselines.get(hourUtc) ?? null;
  const inGameTime = suspect ? suspectTime(during, suspect.world) : null;

  const headline = buildHeadline({
    joinsBefore,
    joinsDuring,
    minutesAfterJoin,
    joinWorld,
    suspect,
  });

  const details: string[] = [
    `${formatUtcClock(episode.start)} UTC`,
    durationLabel(durationMs),
    `TPS ${averageTps.toFixed(2)} avg / ${worstTps.toFixed(2)} worst`,
    `MSPT ${averageMspt.toFixed(1)} avg / ${worstMspt.toFixed(1)} max`,
    `${formatCount(joinsBefore + joinsDuring)} join${joinsBefore + joinsDuring === 1 ? "" : "s"}`,
  ];
  if (hourBaseline !== null) {
    details.push(`typical for this hour ${hourBaseline.toFixed(2)} TPS`);
  }
  if (inGameTime !== null) {
    details.push(minecraftTimeLabel(inGameTime));
  }

  const severity =
    Math.max(0, 20 - worstTps) / 4 +
    worstMspt / 50 +
    Math.min(durationMs / 60_000, 30) / 10;

  return {
    start: episode.start,
    end: episode.end,
    durationMs,
    sampleCount: points.length,
    worstTps,
    averageTps,
    worstMspt,
    averageMspt,
    hourUtc,
    hourBaselineTps: hourBaseline,
    headline,
    detail: details.join(" · "),
    joinsBefore,
    joinsDuring,
    minutesAfterJoin,
    inGameTime,
    suspect,
    severity,
  };
}

function compareWorlds(previous: SamplePoint[], during: SamplePoint[]): LagSuspect | null {
  const before = worldTotals(previous);
  const after = worldTotals(during);
  if (before.size === 0 || after.size === 0) {
    return null;
  }

  const suspects: LagSuspect[] = [];
  for (const [world, afterTotals] of after) {
    const beforeTotals = before.get(world);
    if (!beforeTotals) {
      continue;
    }
    const entitiesBefore = averageOf(beforeTotals.entities);
    const entitiesAfter = afterTotals.entities.max;
    const chunksBefore = averageOf(beforeTotals.chunks);
    const chunksAfter = afterTotals.chunks.max;
    const playersBefore = averageOf(beforeTotals.players);
    const playersAfter = afterTotals.players.max;
    const entitiesPercent = percentChange(entitiesBefore, entitiesAfter);
    const chunksPercent = percentChange(chunksBefore, chunksAfter);

    suspects.push({
      cause: "entities",
      world,
      entitiesBefore,
      entitiesAfter,
      entitiesPercent,
      chunksBefore,
      chunksAfter,
      chunksPercent,
      playersBefore,
      playersAfter,
      playersDelta: playersAfter - playersBefore,
      msptAfter: afterTotals.mspt.max > 0 ? afterTotals.mspt.max : null,
    });
  }

  const entityRise = suspects
    .filter(
      (world) =>
        world.entitiesAfter > world.entitiesBefore &&
        world.entitiesPercent !== null &&
        world.entitiesPercent >= 10 &&
        (world.entitiesAfter - world.entitiesBefore >= 10 || world.entitiesBefore < 5),
    )
    .sort(
      (a, b) =>
        (b.entitiesPercent ?? 0) - (a.entitiesPercent ?? 0) ||
        b.entitiesAfter - a.entitiesAfter,
    )[0];
  if (entityRise) {
    return entityRise;
  }

  const chunkRise = suspects
    .filter(
      (world) =>
        world.chunksAfter > world.chunksBefore &&
        world.chunksPercent !== null &&
        world.chunksPercent >= 10 &&
        world.chunksAfter - world.chunksBefore >= 10,
    )
    .sort(
      (a, b) => (b.chunksPercent ?? 0) - (a.chunksPercent ?? 0) || b.chunksAfter - a.chunksAfter,
    )[0];
  if (chunkRise) {
    return { ...chunkRise, cause: "chunks" };
  }

  const playerRise = suspects
    .filter((world) => world.playersDelta >= 2)
    .sort((a, b) => b.playersDelta - a.playersDelta)[0];
  if (playerRise) {
    return { ...playerRise, cause: "players" };
  }

  return null;
}

function worldTotals(points: SamplePoint[]): Map<string, WorldTotals> {
  const totals = new Map<string, WorldTotals>();
  for (const point of points) {
    for (const world of point.worlds) {
      let entry = totals.get(world.world);
      if (!entry) {
        entry = {
          entities: { sum: 0, count: 0, max: 0 },
          chunks: { sum: 0, count: 0, max: 0 },
          players: { sum: 0, count: 0, max: 0 },
          mspt: { sum: 0, count: 0, max: 0 },
          time: null,
        };
        totals.set(world.world, entry);
      }
      addValue(entry.entities, world.entities);
      addValue(entry.chunks, world.chunks);
      addValue(entry.players, world.players);
      addValue(entry.mspt, world.mspt);
      if (entry.time === null && world.time > 0) {
        entry.time = world.time;
      }
    }
  }
  return totals;
}

function buildHeadline(input: {
  joinsBefore: number;
  joinsDuring: number;
  minutesAfterJoin: number | null;
  joinWorld: string | null;
  suspect: LagSuspect | null;
}): string {
  const { joinsBefore, joinsDuring, minutesAfterJoin, joinWorld, suspect } = input;
  const qualifying = suspect?.entitiesPercent !== null && (suspect?.entitiesPercent ?? 0) >= 5;
  const suffix =
    suspect && qualifying
      ? `; entities +${Math.round(suspect.entitiesPercent ?? 0)}%`
      : suspect && suspect.chunksPercent !== null && suspect.chunksPercent >= 5
        ? `; chunks +${Math.round(suspect.chunksPercent)}%`
        : "";

  if (joinsBefore > 0 && joinWorld) {
    const timing =
      minutesAfterJoin && minutesAfterJoin > 0
        ? `${minutesAfterJoin} minute${minutesAfterJoin === 1 ? "" : "s"} after`
        : "just as";
    return `TPS dropped ${timing} ${formatCount(joinsBefore)} player${
      joinsBefore === 1 ? "" : "s"
    } entered ${joinWorld}${suffix}`;
  }

  if (suspect?.cause === "entities" && suspect.entitiesPercent !== null) {
    return `TPS dropped while entities in ${suspect.world} rose ${Math.round(
      suspect.entitiesPercent,
    )}%`;
  }

  if (suspect?.cause === "chunks" && suspect.chunksPercent !== null) {
    return `TPS dropped while chunks in ${suspect.world} rose ${Math.round(
      suspect.chunksPercent,
    )}%`;
  }

  if (suspect?.cause === "players" && suspect.playersDelta > 0) {
    return `TPS dropped as ${formatCount(suspect.playersDelta)} extra player${
      suspect.playersDelta === 1 ? "" : "s"
    } entered ${suspect.world}`;
  }

  if (joinsDuring > 0) {
    return `TPS dropped while ${formatCount(joinsDuring)} players joined`;
  }

  return "TPS dropped without a clear world-load or join spike";
}

/** Average TPS for each UTC hour over the week before the current window. */
async function hourBaselineAverages(
  serverId: string,
  hours: Set<number>,
  currentWindowStart: number,
): Promise<Map<number, number>> {
  const since = currentWindowStart - 7 * 24 * 60 * 60 * 1000;
  const db = await getDb();
  const rows = await db
    .collection("samples")
    .aggregate([
      {
        $match: {
          server_id: serverId,
          ts: { $gte: since, $lt: currentWindowStart },
        },
      },
      {
        $group: {
          _id: { $hour: { $toDate: "$ts" } },
          tps: { $avg: "$tps1" },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const baselines = new Map<number, number>();
  for (const row of rows) {
    const hour = Number(row._id);
    const count = Number(row.count);
    const value = Number(row.tps);
    if (hours.has(hour) && count >= 3 && Number.isFinite(value)) {
      baselines.set(hour, value);
    }
  }
  return baselines;
}

/** The world that gained the most players between the pre-window and the drop. */
function playerJoinWorld(previous: SamplePoint[], during: SamplePoint[]): string | null {
  const before = worldTotals(previous);
  const after = worldTotals(during);
  let best: { world: string; delta: number } | null = null;

  for (const [world, afterTotals] of after) {
    const beforeTotals = before.get(world);
    if (!beforeTotals) {
      continue;
    }
    const delta = afterTotals.players.max - averageOf(beforeTotals.players);
    if (delta >= 1 && (!best || delta > best.delta)) {
      best = { world, delta };
    }
  }
  return best?.world ?? null;
}

function suspectTime(points: SamplePoint[], world: string): number | null {
  let ticks: number | null = null;
  for (const point of points) {
    const match = point.worlds.find((candidate) => candidate.world === world);
    if (match && match.time > 0) {
      ticks = match.time;
    }
  }
  return ticks;
}

function parseWorlds(value: unknown): WorldPoint[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const row = item as Record<string, unknown>;
    const name = typeof row.world === "string" && row.world.trim() ? row.world.trim() : "world";
    return [
      {
        world: name,
        chunks: Math.max(0, finite(row.chunks)),
        entities: Math.max(0, finite(row.entities)),
        players: Math.max(0, finite(row.players)),
        mspt: Math.max(0, finite(row.mspt)),
        time: Math.max(0, finite(row.time)),
      },
    ];
  });
}

function addValue(
  bucket: { sum: number; count: number; max: number },
  value: number,
): void {
  bucket.sum += value;
  bucket.count += 1;
  bucket.max = Math.max(bucket.max, value);
}

function averageOf(bucket: { sum: number; count: number }): number {
  return bucket.count > 0 ? bucket.sum / bucket.count : 0;
}

function percentChange(before: number, after: number): number | null {
  if (before <= 0) {
    return after > 0 ? null : 0;
  }
  return ((after - before) / before) * 100;
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function finite(value: unknown, fallback = 0): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function formatCount(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

function formatUtcClock(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(
    date.getUTCMinutes(),
  ).padStart(2, "0")}`;
}

function durationLabel(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

/** Minecraft tick 0 is 06:00; 1000 ticks pass per in-game hour. */
function minecraftTimeLabel(ticks: number): string {
  const normalized = ((Math.round(ticks) % 24_000) + 24_000) % 24_000;
  const totalMinutes = Math.round((normalized / 1000) * 60 + 6 * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const phase =
    hours >= 6 && hours < 12
      ? "morning"
      : hours >= 12 && hours < 18
        ? "afternoon"
        : hours >= 18 && hours < 22
          ? "evening"
          : "night";
  return `in-game ${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0",
  )} (${phase})`;
}
