import { getDb } from "./db";
import type { IngestPayload, ServerRecord } from "./servers";

export type AlertKind = "tps" | "storage" | "offline";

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

async function transition(
  db: Awaited<ReturnType<typeof getDb>>,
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

  const [samples, restartCount, lastRestart, tpsAlert, storageAlert, webhookAccess] =
    await Promise.all([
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
      db.collection("server_alerts").findOne({ server_id: server.id, kind: "tps" }),
      db.collection("server_alerts").findOne({ server_id: server.id, kind: "storage" }),
      ownerHasWebhookAccess(server.user_id),
    ]);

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
