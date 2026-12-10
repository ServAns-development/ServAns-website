export type CollectionSettings = {
  intervalSeconds: number;
  worldStats: boolean;
  onlinePlayers: boolean;
  plugins: boolean;
  pluginScanMinutes: number;
};

export type RetentionSettings = {
  rawDays: number;
  minuteDays: number;
  hourDays: number;
};

export type MaintenanceSettings = {
  intervalSeconds: number;
};

export type PrivacySettings = {
  storeIps: boolean;
};

export type LoggingSettings = {
  debug: boolean;
};

export type AlertSettings = {
  enabled: boolean;
  /** Discord webhook URL; empty disables Discord delivery. */
  discordWebhook: string;
  /** TPS at or below this value raises a performance alert. */
  tpsThreshold: number;
  /** Minutes without a sample before the server is considered offline. */
  offlineMinutes: number;
  /** Disk usage in GB above which a storage alert fires. 0 disables it. */
  storageLimitGb: number;
  restartAlerts: boolean;
  /** Heap growth in MB per hour that counts as a leak trend. 0 disables it. */
  memoryTrendMbPerHour: number;
  /** Alert when disk growth projects a full disk within this many days. 0 disables it. */
  diskForecastDays: number;
  /** Average CPU percentage that counts as sustained high load. 0 disables it. */
  cpuHighPercent: number;
  /** Window in minutes over which the CPU average is measured. */
  cpuSustainedMinutes: number;
  /** Player-count deviation from the usual count for this hour, in percent. 0 disables it. */
  playerAnomalyPercent: number;
};

export type ThemeSettings = {
  title: string;
  accentColor: string;
  logoUrl: string;
};

export type ServerSettings = {
  collection: CollectionSettings;
  retention: RetentionSettings;
  maintenance: MaintenanceSettings;
  privacy: PrivacySettings;
  logging: LoggingSettings;
  alerts: AlertSettings;
  theme: ThemeSettings;
};

export const DEFAULT_SERVER_SETTINGS: ServerSettings = {
  collection: {
    intervalSeconds: 60,
    worldStats: true,
    onlinePlayers: true,
    plugins: true,
    pluginScanMinutes: 30,
  },
  retention: {
    rawDays: 7,
    minuteDays: 30,
    hourDays: 365,
  },
  maintenance: {
    intervalSeconds: 60,
  },
  privacy: {
    storeIps: false,
  },
  logging: {
    debug: false,
  },
  alerts: {
    enabled: true,
    discordWebhook: "",
    tpsThreshold: 19,
    offlineMinutes: 5,
    storageLimitGb: 0,
    restartAlerts: true,
    memoryTrendMbPerHour: 128,
    diskForecastDays: 7,
    cpuHighPercent: 90,
    cpuSustainedMinutes: 15,
    playerAnomalyPercent: 60,
  },
  theme: {
    title: "ServAns",
    accentColor: "#ededed",
    logoUrl: "",
  },
};

export function normalizeServerSettings(
  value: unknown,
  base: ServerSettings = DEFAULT_SERVER_SETTINGS,
): ServerSettings {
  const root = object(value);
  const collection = object(root.collection);
  const retention = object(root.retention);
  const maintenance = object(root.maintenance);
  const privacy = object(root.privacy);
  const logging = object(root.logging);
  const alerts = object(root.alerts);
  const theme = object(root.theme);

  return {
    collection: {
      intervalSeconds: integer(collection.intervalSeconds, base.collection.intervalSeconds, 10, 3600),
      worldStats: boolean(collection.worldStats, base.collection.worldStats),
      onlinePlayers: boolean(collection.onlinePlayers, base.collection.onlinePlayers),
      plugins: boolean(collection.plugins, base.collection.plugins),
      pluginScanMinutes: integer(
        collection.pluginScanMinutes,
        base.collection.pluginScanMinutes,
        1,
        1440,
      ),
    },
    retention: {
      rawDays: integer(retention.rawDays, base.retention.rawDays, 1, 3650),
      minuteDays: integer(retention.minuteDays, base.retention.minuteDays, 1, 3650),
      hourDays: integer(retention.hourDays, base.retention.hourDays, 1, 3650),
    },
    maintenance: {
      intervalSeconds: integer(
        maintenance.intervalSeconds,
        base.maintenance.intervalSeconds,
        30,
        3600,
      ),
    },
    privacy: {
      storeIps: boolean(privacy.storeIps, base.privacy.storeIps),
    },
    logging: {
      debug: boolean(logging.debug, base.logging.debug),
    },
    alerts: {
      enabled: boolean(alerts.enabled, base.alerts.enabled),
      discordWebhook: httpUrl(alerts.discordWebhook, base.alerts.discordWebhook),
      tpsThreshold: integer(alerts.tpsThreshold, base.alerts.tpsThreshold, 1, 20),
      offlineMinutes: integer(alerts.offlineMinutes, base.alerts.offlineMinutes, 1, 1440),
      storageLimitGb: integer(alerts.storageLimitGb, base.alerts.storageLimitGb, 0, 1_000_000),
      restartAlerts: boolean(alerts.restartAlerts, base.alerts.restartAlerts),
      memoryTrendMbPerHour: integer(
        alerts.memoryTrendMbPerHour,
        base.alerts.memoryTrendMbPerHour,
        0,
        100_000,
      ),
      diskForecastDays: integer(
        alerts.diskForecastDays,
        base.alerts.diskForecastDays,
        0,
        365,
      ),
      cpuHighPercent: integer(alerts.cpuHighPercent, base.alerts.cpuHighPercent, 0, 100),
      cpuSustainedMinutes: integer(
        alerts.cpuSustainedMinutes,
        base.alerts.cpuSustainedMinutes,
        5,
        1440,
      ),
      playerAnomalyPercent: integer(
        alerts.playerAnomalyPercent,
        base.alerts.playerAnomalyPercent,
        0,
        1000,
      ),
    },
    theme: {
      title: text(theme.title, base.theme.title, 60) || base.theme.title || "ServAns",
      accentColor: color(theme.accentColor, base.theme.accentColor),
      logoUrl: httpUrl(theme.logoUrl, base.theme.logoUrl),
    },
  };
}

export function pluginSettings(settings: ServerSettings) {
  return {
    collection: settings.collection,
    retention: settings.retention,
    maintenance: settings.maintenance,
    privacy: settings.privacy,
    logging: settings.logging,
    theme: settings.theme,
  };
}

function object(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function integer(value: unknown, fallback: number, min: number, max: number): number {
  const number = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, Math.round(number)));
}

function boolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function text(value: unknown, fallback: string, max: number): string {
  if (typeof value !== "string") {
    return fallback;
  }
  return value.trim().slice(0, max);
}

function httpUrl(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim().slice(0, 500);
  if (!trimmed) {
    return "";
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : fallback;
  } catch {
    return fallback;
  }
}

function color(value: unknown, fallback: string): string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim())
    ? value.trim().toLowerCase()
    : fallback;
}
