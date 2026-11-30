import { getDb } from "./db";
import { listAllServers, listAllUsers, isOnline } from "./servers";
import { listDiscordConnections } from "./connections";
import { formatDate } from "./format";

const DAY_MS = 24 * 60 * 60 * 1000;

export type DailySampleCount = {
  day: number;
  label: string;
  samples: number;
};

export type TopServerUsage = {
  id: string;
  name: string;
  ownerName: string;
  samples: number;
};

export type UsageHealth = {
  generatedAt: number;
  users: {
    total: number;
    admins: number;
    premiumActive: number;
    trials: number;
    new7d: number;
    new30d: number;
    discord: number;
  };
  servers: {
    total: number;
    online: number;
    stale: number;
    neverSeen: number;
    new7d: number;
    new30d: number;
  };
  samples: {
    total: number;
    lastHour: number;
    last24h: number;
    latestAt: number;
    daily: DailySampleCount[];
  };
  storage: {
    dataSize: number;
    storageSize: number;
    indexSize: number;
    objects: number;
    collections: number;
  };
  topServers: TopServerUsage[];
};

export async function getUsageHealth(): Promise<UsageHealth> {
  const now = Date.now();
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;
  const chartStart = dayStart - 6 * DAY_MS;

  const db = await getDb();
  const samples = db.collection("samples");

  const [
    users,
    servers,
    discordConnections,
    dbStats,
    sampleTotal,
    samplesLastHour,
    samplesLast24h,
    latestSample,
    dailyRows,
    topRows,
  ] = await Promise.all([
    listAllUsers(),
    listAllServers(),
    listDiscordConnections(),
    db.stats(),
    samples.countDocuments(),
    samples.countDocuments({ ts: { $gte: now - 60 * 60 * 1000 } }),
    samples.countDocuments({ ts: { $gte: now - DAY_MS } }),
    samples.find({}, { projection: { _id: 0, ts: 1 } }).sort({ ts: -1 }).limit(1).next(),
    samples
      .aggregate([
        { $match: { ts: { $gte: chartStart } } },
        {
          $group: {
            _id: { $subtract: ["$ts", { $mod: ["$ts", DAY_MS] }] },
            samples: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    samples
      .aggregate([
        { $match: { ts: { $gte: now - 7 * DAY_MS } } },
        { $group: { _id: "$server_id", samples: { $sum: 1 } } },
        { $sort: { samples: -1 } },
        { $limit: 8 },
      ])
      .toArray(),
  ]);

  const dailyCounts = new Map<number, number>();
  for (const row of dailyRows) {
    dailyCounts.set(Number(row._id), Number(row.samples) || 0);
  }
  const daily: DailySampleCount[] = Array.from({ length: 7 }, (_, index) => {
    const day = chartStart + index * DAY_MS;
    return {
      day,
      label: formatDate(day),
      samples: dailyCounts.get(day) ?? 0,
    };
  });

  const serverById = new Map(servers.map((server) => [server.id, server]));
  const topServers: TopServerUsage[] = topRows.map((row) => {
    const server = serverById.get(String(row._id));
    return {
      id: String(row._id),
      name: server?.name ?? "Deleted server",
      ownerName: server?.owner_name || server?.owner_email || "Unknown owner",
      samples: Number(row.samples) || 0,
    };
  });

  const premiumActive = users.filter(
    (entry) =>
      entry.plan === "premium" &&
      (entry.premium_until === 0 || entry.premium_until > now),
  ).length;
  const trials = users.filter(
    (entry) => entry.plan === "premium" && entry.premium_until > now,
  ).length;

  return {
    generatedAt: now,
    users: {
      total: users.length,
      admins: users.filter((entry) => entry.role === "admin").length,
      premiumActive,
      trials,
      new7d: users.filter((entry) => entry.created_at >= now - 7 * DAY_MS).length,
      new30d: users.filter((entry) => entry.created_at >= now - 30 * DAY_MS).length,
      discord: discordConnections.length,
    },
    servers: {
      total: servers.length,
      online: servers.filter(isOnline).length,
      stale: servers.filter(
        (server) => !server.last_seen_at || server.last_seen_at < now - 7 * DAY_MS,
      ).length,
      neverSeen: servers.filter((server) => !server.last_seen_at).length,
      new7d: servers.filter((server) => server.created_at >= now - 7 * DAY_MS).length,
      new30d: servers.filter((server) => server.created_at >= now - 30 * DAY_MS).length,
    },
    samples: {
      total: sampleTotal,
      lastHour: samplesLastHour,
      last24h: samplesLast24h,
      latestAt: Number(latestSample?.ts) || 0,
      daily,
    },
    storage: {
      dataSize: Number(dbStats.dataSize) || 0,
      storageSize: Number(dbStats.storageSize) || 0,
      indexSize: Number(dbStats.indexSize) || 0,
      objects: Number(dbStats.objects) || 0,
      collections: Number(dbStats.collections) || 0,
    },
    topServers,
  };
}
