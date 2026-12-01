import { getDb } from "./db";

/** UTC day key (YYYY-MM-DD) used for player presence history. */
export function dayKey(ts: number): string {
  return new Date(ts).toISOString().slice(0, 10);
}

function dayList(days: number, now = Date.now()): string[] {
  const list: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    list.push(dayKey(now - offset * 24 * 60 * 60 * 1000));
  }
  return list;
}

export type GrowthPoint = {
  day: string;
  newPlayers: number;
  returning: number;
  active: number;
};

export type PlayerGrowth = {
  points: GrowthPoint[];
  trackedPlayers: number;
  activeToday: number;
  newToday: number;
  newInRange: number;
};

/** Daily new-versus-returning player counts, based on each player's first seen day. */
export async function getPlayerGrowth(serverId: string, days = 30): Promise<PlayerGrowth> {
  const db = await getDb();
  const dayKeys = dayList(days);
  const rows = await db
    .collection("player_days")
    .find(
      { server_id: serverId, day: { $gte: dayKeys[0] } },
      { projection: { _id: 0, uuid: 1, day: 1 } },
    )
    .toArray();

  const uuids = Array.from(new Set(rows.map((row) => String(row.uuid))));
  const players = uuids.length
    ? await db
        .collection("players")
        .find(
          { server_id: serverId, uuid: { $in: uuids } },
          { projection: { _id: 0, uuid: 1, first_day: 1 } },
        )
        .toArray()
    : [];
  const firstDay = new Map(players.map((row) => [String(row.uuid), String(row.first_day)]));

  const seen = new Map<string, Set<string>>();
  for (const row of rows) {
    const day = String(row.day);
    let bucket = seen.get(day);
    if (!bucket) {
      bucket = new Set();
      seen.set(day, bucket);
    }
    bucket.add(String(row.uuid));
  }

  const points: GrowthPoint[] = dayKeys.map((day) => {
    const bucket = seen.get(day) ?? new Set<string>();
    let newPlayers = 0;
    let returning = 0;
    for (const uuid of bucket) {
      if ((firstDay.get(uuid) ?? day) === day) {
        newPlayers += 1;
      } else {
        returning += 1;
      }
    }
    return { day, newPlayers, returning, active: bucket.size };
  });

  const today = points[points.length - 1];
  const trackedPlayers = await db
    .collection("players")
    .countDocuments({ server_id: serverId });
  const newInRange = await db.collection("players").countDocuments({
    server_id: serverId,
    first_day: { $gte: dayKeys[0] },
  });

  return {
    points,
    trackedPlayers,
    activeToday: today?.active ?? 0,
    newToday: today?.newPlayers ?? 0,
    newInRange,
  };
}

export type RetentionRow = {
  day: string;
  cohort: number;
  /** Players from this cohort seen one day later, or null if not measurable yet. */
  d1: number | null;
  d7: number | null;
};

export type PlayerRetention = {
  rows: RetentionRow[];
  d1Rate: number | null;
  d7Rate: number | null;
  measuredCohorts: number;
};

/**
 * Cohort retention: group players by the day they were first seen, then count
 * how many came back the next day and a week later.
 */
export async function getPlayerRetention(serverId: string, days = 14): Promise<PlayerRetention> {
  const db = await getDb();
  const dayKeys = dayList(days);
  const since = dayKeys[0];

  const cohortRows = await db
    .collection("players")
    .find(
      { server_id: serverId, first_day: { $gte: since } },
      { projection: { _id: 0, uuid: 1, first_day: 1 } },
    )
    .toArray();

  const presenceRows = await db
    .collection("player_days")
    .find(
      { server_id: serverId, day: { $gte: since } },
      { projection: { _id: 0, uuid: 1, day: 1 } },
    )
    .toArray();

  const presence = new Map<string, Set<string>>();
  for (const row of presenceRows) {
    const day = String(row.day);
    let bucket = presence.get(day);
    if (!bucket) {
      bucket = new Set();
      presence.set(day, bucket);
    }
    bucket.add(String(row.uuid));
  }

  const cohorts = new Map<string, Set<string>>();
  for (const row of cohortRows) {
    const day = String(row.first_day);
    let bucket = cohorts.get(day);
    if (!bucket) {
      bucket = new Set();
      cohorts.set(day, bucket);
    }
    bucket.add(String(row.uuid));
  }

  const today = dayKey(Date.now());
  const index = new Map(dayKeys.map((day, position) => [day, position]));

  const rows: RetentionRow[] = dayKeys.map((day) => {
    const cohort = cohorts.get(day) ?? new Set<string>();
    const position = index.get(day) ?? 0;
    const nextDay = dayKeys[position + 1];
    const weekLater = dayKeys[position + 7];
    const d1 = nextDay
      ? countRetained(cohort, presence.get(nextDay))
      : null;
    const d7 =
      weekLater && weekLater <= today ? countRetained(cohort, presence.get(weekLater)) : null;
    return { day, cohort: cohort.size, d1, d7 };
  });

  const measuredD1 = rows.filter((row) => row.cohort > 0 && row.d1 !== null);
  const measuredD7 = rows.filter((row) => row.cohort > 0 && row.d7 !== null);
  const d1Players = measuredD1.reduce((total, row) => total + row.cohort, 0);
  const d1Retained = measuredD1.reduce((total, row) => total + (row.d1 ?? 0), 0);
  const d7Players = measuredD7.reduce((total, row) => total + row.cohort, 0);
  const d7Retained = measuredD7.reduce((total, row) => total + (row.d7 ?? 0), 0);

  return {
    rows,
    d1Rate: d1Players > 0 ? d1Retained / d1Players : null,
    d7Rate: d7Players > 0 ? d7Retained / d7Players : null,
    measuredCohorts: measuredD7.length,
  };
}

function countRetained(cohort: Set<string>, present: Set<string> | undefined): number {
  if (!present) {
    return 0;
  }
  let count = 0;
  for (const uuid of cohort) {
    if (present.has(uuid)) {
      count += 1;
    }
  }
  return count;
}

export type AltPlayer = {
  uuid: string;
  name: string;
  lastSeen: number;
};

export type AltGroup = {
  ip: string;
  players: AltPlayer[];
  lastSeen: number;
};

/**
 * Players who have shared a stored address, which can hint at alt accounts.
 * Requires the server owner to have enabled IP storage.
 */
export async function getAltAccounts(serverId: string): Promise<AltGroup[]> {
  const db = await getDb();
  const rows = await db
    .collection("player_locations")
    .find(
      { server_id: serverId },
      { projection: { _id: 0, uuid: 1, name: 1, ip: 1, last_seen: 1 } },
    )
    .toArray();

  const groups = new Map<string, AltGroup>();
  for (const row of rows) {
    const ip = String(row.ip ?? "");
    if (!ip) {
      continue;
    }
    let group = groups.get(ip);
    if (!group) {
      group = { ip, players: [], lastSeen: 0 };
      groups.set(ip, group);
    }
    const lastSeen = Number(row.last_seen) || 0;
    group.players.push({
      uuid: String(row.uuid ?? ""),
      name: String(row.name ?? "").trim() || "Unknown",
      lastSeen,
    });
    group.lastSeen = Math.max(group.lastSeen, lastSeen);
  }

  return Array.from(groups.values())
    .filter((group) => group.players.length > 1)
    .map((group) => ({
      ...group,
      players: group.players.sort(
        (a, b) => b.lastSeen - a.lastSeen || a.name.localeCompare(b.name),
      ),
    }))
    .sort((a, b) => b.players.length - a.players.length || b.lastSeen - a.lastSeen);
}
