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

export type PlayerSessionRow = {
  start: number;
  end: number;
  duration: number;
};

export type PlayerDirectoryRow = {
  uuid: string;
  name: string;
  firstSeen: number;
  lastSeen: number;
  firstDay: string;
  daysActive: number;
  sessionCount: number;
  playMs: number;
};

/**
 * Every player the server has tracked, newest activity first. Used by the
 * player directory and to link into individual profiles.
 */
export async function getPlayerDirectory(
  serverId: string,
  limit = 200,
): Promise<PlayerDirectoryRow[]> {
  const db = await getDb();
  const players = await db
    .collection("players")
    .find({ server_id: serverId })
    .sort({ last_seen: -1 })
    .limit(Math.min(Math.max(1, limit), 500))
    .toArray();
  if (players.length === 0) {
    return [];
  }

  const uuids = players.map((player) => String(player.uuid));
  const [dayRows, sessionRows] = await Promise.all([
    db
      .collection("player_days")
      .aggregate([
        { $match: { server_id: serverId, uuid: { $in: uuids } } },
        { $group: { _id: "$uuid", days: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection("player_sessions")
      .aggregate([
        { $match: { server_id: serverId, uuid: { $in: uuids } } },
        {
          $group: {
            _id: "$uuid",
            sessions: { $sum: 1 },
            playMs: {
              $sum: {
                $subtract: [{ $ifNull: ["$end", "$start"] }, "$start"],
              },
            },
          },
        },
      ])
      .toArray(),
  ]);

  const days = new Map(dayRows.map((row) => [String(row._id), Number(row.days) || 0]));
  const sessions = new Map(
    sessionRows.map((row) => [
      String(row._id),
      { sessions: Number(row.sessions) || 0, playMs: Number(row.playMs) || 0 },
    ]),
  );

  return players.map((player) => {
    const uuid = String(player.uuid);
    const session = sessions.get(uuid);
    return {
      uuid,
      name: String(player.name ?? "").trim() || "Unknown",
      firstSeen: Number(player.first_seen) || 0,
      lastSeen: Number(player.last_seen) || 0,
      firstDay: String(player.first_day ?? ""),
      daysActive: days.get(uuid) ?? 0,
      sessionCount: session?.sessions ?? 0,
      playMs: session?.playMs ?? 0,
    };
  });
}

export type PlayerProfile = {
  uuid: string;
  name: string;
  firstSeen: number;
  lastSeen: number;
  firstDay: string;
  daysActive: number;
  sessionCount: number;
  playMs: number;
  averageSessionMs: number | null;
  longestSessionMs: number | null;
  recentSessions: PlayerSessionRow[];
  countries: Array<{ code: string; name: string }>;
  /** IP groups this player shares with other names, when IP storage is on. */
  shared: AltGroup[];
  online: boolean;
};

/** Everything the profile page shows for one player. */
export async function getPlayerProfile(
  serverId: string,
  uuid: string,
): Promise<PlayerProfile | null> {
  const db = await getDb();
  const player = await db
    .collection("players")
    .findOne({ server_id: serverId, uuid });
  if (!player) {
    return null;
  }

  const [daysActive, sessionAgg, sessionRows, onlineRow, shared] = await Promise.all([
    db.collection("player_days").countDocuments({ server_id: serverId, uuid }),
    db
      .collection("player_sessions")
      .aggregate([
        { $match: { server_id: serverId, uuid } },
        {
          $group: {
            _id: null,
            sessions: { $sum: 1 },
            playMs: {
              $sum: {
                $subtract: [{ $ifNull: ["$end", "$start"] }, "$start"],
              },
            },
            longest: {
              $max: { $subtract: [{ $ifNull: ["$end", "$start"] }, "$start"] },
            },
          },
        },
      ])
      .toArray(),
    db
      .collection("player_sessions")
      .find(
        { server_id: serverId, uuid },
        { projection: { _id: 0, start: 1, end: 1 }, sort: { start: -1 }, limit: 12 },
      )
      .toArray(),
    db.collection("online_players").findOne(
      { server_id: serverId, uuid },
      { projection: { _id: 1 } },
    ),
    getAltAccounts(serverId),
  ]);

  const aggregate = sessionAgg[0];
  const sessionCount = Number(aggregate?.sessions) || 0;
  const playMs = Number(aggregate?.playMs) || 0;
  const longestSessionMs = Number(aggregate?.longest) || 0;

  const { resolveCountries } = await import("./geo");
  const locations = await db
    .collection("player_locations")
    .find(
      { server_id: serverId, uuid },
      { projection: { _id: 0, ip: 1 } },
    )
    .toArray();
  const resolved = await resolveCountries(locations.map((row) => String(row.ip ?? "")));
  const countries = Array.from(
    new Map(
      Array.from(resolved.values()).map((country) => [country.code, country]),
    ).values(),
  );

  return {
    uuid,
    name: String(player.name ?? "").trim() || "Unknown",
    firstSeen: Number(player.first_seen) || 0,
    lastSeen: Number(player.last_seen) || 0,
    firstDay: String(player.first_day ?? ""),
    daysActive,
    sessionCount,
    playMs,
    averageSessionMs: sessionCount > 0 ? playMs / sessionCount : null,
    longestSessionMs: longestSessionMs > 0 ? longestSessionMs : null,
    recentSessions: sessionRows
      .map((row) => {
        const start = Number(row.start) || 0;
        const end = Number(row.end) || start;
        return { start, end, duration: Math.max(0, end - start) };
      })
      .filter((session) => session.start > 0)
      .sort((a, b) => b.start - a.start),
    countries,
    shared: shared.filter((group) => group.players.some((member) => member.uuid === uuid)),
    online: Boolean(onlineRow),
  };
}

export type SessionStat = {
  uuid: string;
  name: string;
  sessions: number;
  playMs: number;
};

export type SessionStats = {
  sessions: number;
  averageMs: number | null;
  longestMs: number | null;
  totalMs: number;
  players: SessionStat[];
};

/** Session-length summary over a window, used for the growth page. */
export async function getSessionStats(serverId: string, days = 30): Promise<SessionStats> {
  const db = await getDb();
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  const rows = await db
    .collection("player_sessions")
    .aggregate([
      { $match: { server_id: serverId, start: { $gte: since } } },
      {
        $group: {
          _id: "$uuid",
          name: { $last: "$name" },
          sessions: { $sum: 1 },
          playMs: {
            $sum: {
              $subtract: [{ $ifNull: ["$end", "$start"] }, "$start"],
            },
          },
          longest: {
            $max: { $subtract: [{ $ifNull: ["$end", "$start"] }, "$start"] },
          },
        },
      },
    ])
    .toArray();

  let sessions = 0;
  let totalMs = 0;
  let longestMs = 0;
  for (const row of rows) {
    sessions += Number(row.sessions) || 0;
    totalMs += Number(row.playMs) || 0;
    longestMs = Math.max(longestMs, Number(row.longest) || 0);
  }

  const players: SessionStat[] = rows
    .map((row) => ({
      uuid: String(row._id),
      name: String(row.name ?? "").trim() || "Unknown",
      sessions: Number(row.sessions) || 0,
      playMs: Number(row.playMs) || 0,
    }))
    .sort((a, b) => b.playMs - a.playMs)
    .slice(0, 8);

  return {
    sessions,
    averageMs: sessions > 0 ? totalMs / sessions : null,
    longestMs: longestMs > 0 ? longestMs : null,
    totalMs,
    players,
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
