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
