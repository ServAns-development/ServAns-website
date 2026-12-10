import { getDb } from "./db";
import type { IngestPayload, ServerRecord } from "./servers";

export type AlertKind =
  | "tps"
  | "storage"
  | "offline"
  | "memory"
  | "disk"
  | "cpu"
  | "players";

export type AlertEvent = {
  kind: AlertKind | "restart" | "offline-recovered";
  active: boolean;
  title: string;
  detail: string;
};

type DiscordPayload = {
  content: string;
};

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type Db = Awaited<ReturnType<typeof getDb>>;

/** Records state transitions and pushes them to the server's Discord webhook. */
export async function processSampleAlerts(
  server: ServerRecord,
  payload: IngestPayload,
): Promise<void> {
  const settings = server.settings.alerts;
  if (!settings.enabled) {
    return;
  }
  const db = await getDb();
  const events: AlertEvent[] = [];
  const previousSeen = Number(server.last_seen_at) || 0;

  // Notify that a gap ended, since an offline alert cannot be sent while no
  // samples are arriving.
  if (previousSeen > 0) {
    const gapMinutes = (payload.timestamp - previousSeen) / 60_000;
    if (gapMinutes >= settings.offlineMinutes) {
      events.push({
        kind: "offline-recovered",
        active: false,
        title: "Server is back online",
        detail: `No samples arrived for ${Math.round(gapMinutes)} minutes.`,
      });
    }
  }

  const previousUptime = Number(server.last_uptime) || 0;
  const restarted =
    payload.uptime > 0 && previousUptime > 0 && payload.uptime + 60_000 < previousUptime;
  if (restarted) {
    await db.collection("server_events").insertOne({
      server_id: server.id,
      type: "restart",
      at: payload.timestamp,
      uptime: payload.uptime,
    });
    if (settings.restartAlerts) {
      events.push({
        kind: "restart",
        active: false,
        title: "Server restarted",
        detail: `Uptime reset to ${formatDuration(payload.uptime)}.`,
      });
    }
  }

  const tpsLow = payload.tps1 < settings.tpsThreshold;
  const tpsEvent = await transition(db, server.id, "tps", tpsLow, {
    title: tpsLow
      ? `TPS below ${settings.tpsThreshold}`
      : `TPS recovered above ${settings.tpsThreshold}`,
    detail: `Current TPS ${payload.tps1.toFixed(2)} · MSPT ${payload.mspt.toFixed(1)}.`,
  });
  if (tpsEvent) {
    events.push(tpsEvent);
  }

  if (settings.storageLimitGb > 0 && payload.diskTotal > 0) {
    const limit = settings.storageLimitGb * GB;
    const storageHigh = payload.diskUsed >= limit;
    const storageEvent = await transition(db, server.id, "storage", storageHigh, {
      title: storageHigh
        ? "Storage limit reached"
        : `Storage back below ${settings.storageLimitGb} GB`,
      detail: `${formatGb(payload.diskUsed)} used of ${formatGb(limit)} allowed.`,
    });
    if (storageEvent) {
      events.push(storageEvent);
    }
  }

  if (settings.memoryTrendMbPerHour > 0) {
    const memoryEvent = await memoryTrendAlert(
      db,
      server.id,
      payload,
      settings.memoryTrendMbPerHour,
    );
    if (memoryEvent) {
      events.push(memoryEvent);
    }
  }

  if (settings.diskForecastDays > 0 && payload.diskTotal > 0) {
    const diskEvent = await diskForecastAlert(db, server.id, payload, settings.diskForecastDays);
    if (diskEvent) {
      events.push(diskEvent);
    }
  }

  if (settings.cpuHighPercent > 0) {
    const cpuEvent = await cpuHighAlert(
      db,
      server.id,
      payload,
      settings.cpuHighPercent,
      settings.cpuSustainedMinutes,
    );
    if (cpuEvent) {
      events.push(cpuEvent);
    }
  }

  if (settings.playerAnomalyPercent > 0) {
    const playerEvent = await playerAnomalyAlert(
      db,
      server.id,
      payload,
      settings.playerAnomalyPercent,
    );
    if (playerEvent) {
      events.push(playerEvent);
    }
  }

  if (events.length > 0 && settings.discordWebhook) {
    const webhook = (await ownerHasWebhookAccess(server.user_id))
      ? settings.discordWebhook
      : "";
    if (webhook) {
      await sendDiscord(webhook, server.name, events);
    }
  }
}

/** Webhook delivery is Premium-only, judged by the plan of the server owner. */
async function ownerHasWebhookAccess(ownerId: string): Promise<boolean> {
  const db = await getDb();
  const owner = await db
    .collection("users")
    .findOne(
      { id: ownerId },
      { projection: { _id: 0, role: 1, plan: 1, premium_until: 1 } },
    );
  if (!owner) {
    return false;
  }
  if (String(owner.role) === "admin") {
    return true;
  }
  if (owner.plan !== "premium") {
    return false;
  }
  const until = Number(owner.premium_until) || 0;
  return until === 0 || until > Date.now();
}

const MEMORY_WINDOW_MS = 6 * HOUR;
const MEMORY_MIN_SPAN_MS = 2 * HOUR;
const MEMORY_MIN_SAMPLES = 20;

/** Flags a steady heap climb over the last six hours, after the JVM has warmed up. */
async function memoryTrendAlert(
  db: Db,
  serverId: string,
  payload: IngestPayload,
  thresholdMbPerHour: number,
): Promise<AlertEvent | null> {
  // A server that just restarted naturally ramps its heap; wait a full window.
  if (payload.uptime > 0 && payload.uptime < MEMORY_WINDOW_MS) {
    return null;
  }
  const rows = await db
    .collection("samples")
    .find(
      { server_id: serverId, ts: { $gte: payload.timestamp - MEMORY_WINDOW_MS } },
      { projection: { _id: 0, ts: 1, ram_used: 1 } },
    )
    .sort({ ts: 1 })
    .toArray();
  const points = rows
    .map((row) => ({ ts: Number(row.ts), value: Number(row.ram_used) }))
    .filter(
      (point) =>
        Number.isFinite(point.ts) && Number.isFinite(point.value) && point.value > 0,
    );
  if (points.length < MEMORY_MIN_SAMPLES) {
    return null;
  }
  const first = points[0];
  const last = points[points.length - 1];
  const span = last.ts - first.ts;
  if (span < MEMORY_MIN_SPAN_MS) {
    return null;
  }
  const slope = linearSlope(points.map((point) => ({ x: point.ts, y: point.value })));
  const mbPerHour = (slope / MB) * HOUR;
  const leak = mbPerHour >= thresholdMbPerHour && last.value > first.value;
  const direction = `${mbPerHour >= 0 ? "+" : ""}${mbPerHour.toFixed(1)}`;
  return transition(db, serverId, "memory", leak, {
    title: leak ? "Memory trending up" : "Memory trend normal",
    detail: leak
      ? `Heap grew about ${mbPerHour.toFixed(1)} MB/h over ${formatDuration(span)} (${formatMb(first.value)} → ${formatMb(last.value)}) · threshold ${thresholdMbPerHour} MB/h.`
      : `Heap changed ${direction} MB/h over ${formatDuration(span)} · threshold ${thresholdMbPerHour} MB/h.`,
  });
}

const DISK_WINDOW_MS = 24 * HOUR;
const DISK_MIN_SPAN_MS = 4 * HOUR;
const DISK_MIN_SAMPLES = 12;

/** Projects disk growth over the last day and warns when it will fill soon. */
async function diskForecastAlert(
  db: Db,
  serverId: string,
  payload: IngestPayload,
  horizonDays: number,
): Promise<AlertEvent | null> {
  if (payload.diskTotal <= 0) {
    return null;
  }
  const rows = await db
    .collection("samples")
    .find(
      { server_id: serverId, ts: { $gte: payload.timestamp - DISK_WINDOW_MS } },
      { projection: { _id: 0, ts: 1, disk_used: 1, disk_total: 1 } },
    )
    .sort({ ts: 1 })
    .toArray();
  const points = rows
    .map((row) => ({
      ts: Number(row.ts),
      value: Number(row.disk_used),
      total: Number(row.disk_total),
    }))
    .filter(
      (point) =>
        Number.isFinite(point.ts) &&
        Number.isFinite(point.value) &&
        Number.isFinite(point.total) &&
        point.value > 0 &&
        point.total > 0,
    );
  if (points.length < DISK_MIN_SAMPLES) {
    return null;
  }
  const span = points[points.length - 1].ts - points[0].ts;
  if (span < DISK_MIN_SPAN_MS) {
    return null;
  }
  const slope = linearSlope(points.map((point) => ({ x: point.ts, y: point.value })));
  if (slope <= 0) {
    return transition(db, serverId, "disk", false, {
      title: "Disk capacity comfortable",
      detail: `No upward disk trend over the last ${formatDuration(span)}.`,
    });
  }
  const remaining = Math.max(0, payload.diskTotal - payload.diskUsed);
  const days = remaining / (slope * DAY);
  const growthMbPerDay = (slope * DAY) / MB;
  const soon = days <= horizonDays;
  return transition(db, serverId, "disk", soon, {
    title: soon ? "Disk fill forecast" : "Disk capacity comfortable",
    detail: `${formatGb(payload.diskUsed)} of ${formatGb(payload.diskTotal)} used · growing ${growthMbPerDay.toFixed(0)} MB/day · projected full in ${formatDays(days)}${soon ? ` (alert within ${horizonDays} days)` : ""}.`,
  });
}

const CPU_MIN_SAMPLES = 3;

/** Averages CPU over the configured window so one hot sample is not enough. */
async function cpuHighAlert(
  db: Db,
  serverId: string,
  payload: IngestPayload,
  threshold: number,
  windowMinutes: number,
): Promise<AlertEvent | null> {
  const windowMs = windowMinutes * 60_000;
  const rows = await db
    .collection("samples")
    .find(
      { server_id: serverId, ts: { $gte: payload.timestamp - windowMs } },
      { projection: { _id: 0, ts: 1, cpu: 1 } },
    )
    .sort({ ts: 1 })
    .toArray();
  const points = rows
    .map((row) => ({ ts: Number(row.ts), value: Number(row.cpu) }))
    .filter(
      (point) =>
        Number.isFinite(point.ts) && Number.isFinite(point.value) && point.value >= 0,
    );
  if (points.length < CPU_MIN_SAMPLES) {
    return null;
  }
  const span = points[points.length - 1].ts - points[0].ts;
  // Require at least half of the window so a fresh server or a single spike
  // cannot masquerade as sustained load.
  if (span < Math.min(windowMs * 0.5, windowMs - 60_000)) {
    return null;
  }
  const average = points.reduce((total, point) => total + point.value, 0) / points.length;
  const high = average >= threshold;
  return transition(db, serverId, "cpu", high, {
    title: high ? "CPU sustained high" : "CPU within limits",
    detail: `Average ${average.toFixed(0)}% CPU over ${formatDuration(span)} · threshold ${threshold}% for ${windowMinutes} min.`,
  });
}

const PLAYER_BASELINE_MS = 7 * DAY;
const PLAYER_RECENT_MS = 30 * 60_000;
const PLAYER_MIN_BASELINE = 3;
const PLAYER_MIN_SAMPLES = 3;

/** Compares the last half hour with the usual count for the same hour of day. */
async function playerAnomalyAlert(
  db: Db,
  serverId: string,
  payload: IngestPayload,
  thresholdPercent: number,
): Promise<AlertEvent | null> {
  const hour = new Date(payload.timestamp).getUTCHours();
  const [baselineRows, recentRows] = await Promise.all([
    db
      .collection("samples")
      .aggregate([
        {
          $match: {
            server_id: serverId,
            ts: {
              $gte: payload.timestamp - PLAYER_BASELINE_MS,
              $lt: payload.timestamp - PLAYER_RECENT_MS,
            },
          },
        },
        { $match: { $expr: { $eq: [{ $hour: { $toDate: "$ts" } }, hour] } } },
        { $group: { _id: null, avg: { $avg: "$players" }, count: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection("samples")
      .aggregate([
        {
          $match: {
            server_id: serverId,
            ts: { $gte: payload.timestamp - PLAYER_RECENT_MS },
          },
        },
        { $group: { _id: null, avg: { $avg: "$players" }, count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);
  const baselineAverage = Number(baselineRows[0]?.avg);
  const baselineCount = Number(baselineRows[0]?.count) || 0;
  const recentAverage = Number(recentRows[0]?.avg);
  const recentCount = Number(recentRows[0]?.count) || 0;
  if (
    !Number.isFinite(baselineAverage) ||
    baselineAverage < PLAYER_MIN_BASELINE ||
    baselineCount < 5 ||
    !Number.isFinite(recentAverage) ||
    recentCount < PLAYER_MIN_SAMPLES
  ) {
    return null;
  }
  const deviation = ((recentAverage - baselineAverage) / baselineAverage) * 100;
  const anomaly = Math.abs(deviation) >= thresholdPercent;
  const direction = deviation >= 0 ? "spike" : "drop";
  const signed = `${deviation >= 0 ? "+" : ""}${deviation.toFixed(0)}%`;
  return transition(db, serverId, "players", anomaly, {
    title: anomaly ? `Player count ${direction}` : "Player count normal",
    detail: anomaly
      ? `${recentAverage.toFixed(1)} players now vs ${baselineAverage.toFixed(1)} typical for this hour (${signed}) · threshold ±${thresholdPercent}%.`
      : `${recentAverage.toFixed(1)} players now vs ${baselineAverage.toFixed(1)} typical for this hour (${signed}).`,
  });
}

/** Least-squares slope of y over x. Returns 0 when x does not vary. */
function linearSlope(points: { x: number; y: number }[]): number {
  const count = points.length;
  if (count < 2) {
    return 0;
  }
  let sumX = 0;
  let sumY = 0;
  for (const point of points) {
    sumX += point.x;
    sumY += point.y;
  }
  const meanX = sumX / count;
  const meanY = sumY / count;
  // Center the values: timestamps are huge, and the raw sums would lose
  // precision before the slope is computed.
  let numerator = 0;
  let denominator = 0;
  for (const point of points) {
    const dx = point.x - meanX;
    numerator += dx * (point.y - meanY);
    denominator += dx * dx;
  }
  if (denominator === 0) {
    return 0;
  }
  return numerator / denominator;
}

async function transition(
  db: Db,
  serverId: string,
  kind: AlertKind,
  active: boolean,
  message: { title: string; detail: string },
): Promise<AlertEvent | null> {
  const current = await db.collection("server_alerts").findOne({ server_id: serverId, kind });
  if (Boolean(current?.active) === active) {
    return null;
  }
  const now = Date.now();
  await db.collection("server_alerts").updateOne(
    { server_id: serverId, kind },
    {
      $set: {
        active,
        title: message.title,
        detail: message.detail,
        updated_at: now,
        ...(active ? { since: now } : {}),
      },
      $setOnInsert: { server_id: serverId, kind },
    },
    { upsert: true },
  );
  return { kind, active, ...message };
}

async function sendDiscord(
  webhook: string,
  serverName: string,
  events: AlertEvent[],
): Promise<void> {
  const lines = events.map((event) => {
    const icon = event.kind === "restart" ? "🔄" : event.active ? "🔴" : "🟢";
    return `${icon} **${event.title}** — ${event.detail}`;
  });
  const body: DiscordPayload = {
    content: `**${serverName}**\n${lines.join("\n")}`.slice(0, 1900),
  };
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // Alert delivery is best-effort and must never fail an ingest request.
  }
}

export type AlertStatus = {
  kind: AlertKind;
  active: boolean;
  label: string;
  detail: string;
};

export type ServerAlertView = {
  enabled: boolean;
  discordConfigured: boolean;
  alerts: AlertStatus[];
  tpsHealth: {
    samples: number;
    below: number;
    percentBelow: number;
    worst: number;
    average: number;
  };
  restarts: {
    count: number;
    lastAt: number | null;
  };
};

/** Derived alert statuses for the server overview page. */
export async function getServerAlertView(server: ServerRecord): Promise<ServerAlertView> {
  const settings = server.settings.alerts;
  const db = await getDb();
  const now = Date.now();
  const since = now - 24 * 60 * 60 * 1000;

  const [samples, restartCount, lastRestart, alertRows, webhookAccess] = await Promise.all([
    db
      .collection("samples")
      .find(
        { server_id: server.id, ts: { $gte: since } },
        { projection: { _id: 0, tps1: 1 } },
      )
      .toArray(),
    db.collection("server_events").countDocuments({
      server_id: server.id,
      type: "restart",
      at: { $gte: now - 7 * 24 * 60 * 60 * 1000 },
    }),
    db
      .collection("server_events")
      .findOne(
        { server_id: server.id, type: "restart" },
        { sort: { at: -1 }, projection: { _id: 0, at: 1 } },
      ),
    db.collection("server_alerts").find({ server_id: server.id }).toArray(),
    ownerHasWebhookAccess(server.user_id),
  ]);

  const alertStates = new Map(alertRows.map((row) => [String(row.kind), row]));
  const tpsAlert = alertStates.get("tps");
  const storageAlert = alertStates.get("storage");
  const kindActive = (kind: AlertKind) => Boolean(alertStates.get(kind)?.active);
  const kindTitle = (kind: AlertKind, fallback: string) => {
    const title = alertStates.get(kind)?.title;
    return kindActive(kind) && title ? String(title) : fallback;
  };
  const kindDetail = (kind: AlertKind, fallback: string) => {
    const detail = alertStates.get(kind)?.detail;
    return detail ? String(detail) : fallback;
  };

  const tpsValues = samples
    .map((row) => Number(row.tps1))
    .filter((value) => Number.isFinite(value));
  const below = tpsValues.filter((value) => value < settings.tpsThreshold).length;
  const worst = tpsValues.length ? Math.min(...tpsValues) : 20;
  const average = tpsValues.length
    ? tpsValues.reduce((total, value) => total + value, 0) / tpsValues.length
    : 20;

  const offline =
    !server.last_seen_at ||
    now - Number(server.last_seen_at) > settings.offlineMinutes * 60 * 1000;

  const diskUsed = Number(server.last_disk_used) || 0;
  const diskTotal = Number(server.last_disk_total) || 0;
  const storageLimit = settings.storageLimitGb * GB;
  const storageHigh =
    settings.storageLimitGb > 0 && diskUsed > 0 && diskUsed >= storageLimit;

  const alerts: AlertStatus[] = [
    {
      kind: "offline",
      active: offline,
      label: offline ? "Server offline" : "Server online",
      detail: !server.last_seen_at
        ? "No sample has been received yet."
        : `${offline ? "No sample for" : "Last sample"} ${formatMinutes(
            Math.max(0, Math.round((now - Number(server.last_seen_at)) / 60_000)),
          )} ago · threshold ${settings.offlineMinutes} min.`,
    },
    {
      kind: "tps",
      active: Boolean(tpsAlert?.active),
      label: Boolean(tpsAlert?.active) ? `TPS below ${settings.tpsThreshold}` : "TPS healthy",
      detail:
        tpsValues.length === 0
          ? "No samples in the last 24 hours."
          : `${below} of ${tpsValues.length} samples below ${settings.tpsThreshold} in the last 24h · worst ${worst.toFixed(2)}, average ${average.toFixed(2)}.`,
    },
    {
      kind: "storage",
      active: storageHigh || Boolean(storageAlert?.active),
      label: storageHigh ? "Storage limit reached" : "Storage within limit",
      detail:
        diskTotal === 0
          ? "Waiting for the plugin to report disk usage."
          : settings.storageLimitGb > 0
            ? `${formatGb(diskUsed)} used · limit ${settings.storageLimitGb} GB · ${formatGb(diskTotal)} total.`
            : `${formatGb(diskUsed)} used of ${formatGb(diskTotal)} total · set a limit in settings.`,
    },
    {
      kind: "memory",
      active: settings.memoryTrendMbPerHour > 0 && kindActive("memory"),
      label: kindTitle(
        "memory",
        settings.memoryTrendMbPerHour > 0 ? "Memory trend normal" : "Memory trend alerts off",
      ),
      detail: kindDetail(
        "memory",
        settings.memoryTrendMbPerHour > 0
          ? `Waiting for six hours of post-restart history · threshold ${settings.memoryTrendMbPerHour} MB/h.`
          : "Set a memory growth threshold in settings to enable this alert.",
      ),
    },
    {
      kind: "disk",
      active: settings.diskForecastDays > 0 && kindActive("disk"),
      label: kindTitle(
        "disk",
        settings.diskForecastDays > 0 ? "Disk capacity comfortable" : "Disk forecast off",
      ),
      detail: kindDetail(
        "disk",
        settings.diskForecastDays > 0
          ? `Waiting for a day of disk history · alert when full within ${settings.diskForecastDays} days.`
          : "Set a disk forecast horizon in settings to enable this alert.",
      ),
    },
    {
      kind: "cpu",
      active: settings.cpuHighPercent > 0 && kindActive("cpu"),
      label: kindTitle(
        "cpu",
        settings.cpuHighPercent > 0 ? "CPU within limits" : "CPU alerts off",
      ),
      detail: kindDetail(
        "cpu",
        settings.cpuHighPercent > 0
          ? `Sustained CPU above ${settings.cpuHighPercent}% for ${settings.cpuSustainedMinutes} min triggers an alert.`
          : "Set a sustained CPU threshold in settings to enable this alert.",
      ),
    },
    {
      kind: "players",
      active: settings.playerAnomalyPercent > 0 && kindActive("players"),
      label: kindTitle(
        "players",
        settings.playerAnomalyPercent > 0 ? "Player count normal" : "Player anomaly alerts off",
      ),
      detail: kindDetail(
        "players",
        settings.playerAnomalyPercent > 0
          ? `Alerts when the player count differs ${settings.playerAnomalyPercent}% from this hour's usual count.`
          : "Set a player anomaly threshold in settings to enable this alert.",
      ),
    },
  ];

  return {
    enabled: settings.enabled,
    discordConfigured: Boolean(settings.discordWebhook) && webhookAccess,
    alerts,
    tpsHealth: {
      samples: tpsValues.length,
      below,
      percentBelow: tpsValues.length ? below / tpsValues.length : 0,
      worst,
      average,
    },
    restarts: {
      count: restartCount,
      lastAt: lastRestart ? Number(lastRestart.at) || null : null,
    },
  };
}

function formatGb(bytes: number): string {
  return `${(bytes / GB).toFixed(1)} GB`;
}

function formatMb(bytes: number): string {
  const megabytes = bytes / MB;
  return megabytes >= 1024 ? formatGb(bytes) : `${megabytes.toFixed(0)} MB`;
}

function formatDays(days: number): string {
  if (!Number.isFinite(days) || days > 3650) {
    return "over 10 years";
  }
  if (days < 1) {
    return "under a day";
  }
  return `${days.toFixed(1)} days`;
}

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}
