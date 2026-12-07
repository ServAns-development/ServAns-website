import type { PluginRecord } from "./servers";

export type PluginIssueKind = "outdated" | "legacy" | "too-new" | "duplicate";

export type PluginIssue = {
  kind: PluginIssueKind;
  message: string;
};

export type PluginInsight = {
  plugin: PluginRecord;
  apiVersion: string | null;
  issues: PluginIssue[];
};

export type PluginDiagnostics = {
  insights: PluginInsight[];
  summary: string[];
  /** False when the snapshot came from a ServAns plugin that predates apiVersion reporting. */
  metadataAvailable: boolean;
  outdatedCount: number;
  legacyCount: number;
  tooNewCount: number;
  duplicateCount: number;
};

type MinecraftVersion = {
  major: number;
  minor: number;
};

/**
 * Derives the friendly diagnostics shown above the plugin list. Everything is
 * based on the plugin.yml api-version each plugin declares; no external update
 * APIs are involved, so this also works for private and premium plugins.
 */
export function analyzePlugins(
  plugins: PluginRecord[],
  serverVersion: string,
): PluginDiagnostics {
  const server = parseMinecraftVersion(serverVersion);
  const duplicates = findDuplicates(plugins);
  // Older ServAns plugin builds do not send apiVersion at all. In that case an
  // empty value is missing metadata, not evidence of a legacy plugin.
  const metadataAvailable = plugins.some((plugin) => plugin.apiVersion !== null);
  const insights: PluginInsight[] = plugins.map((plugin) => {
    const issues: PluginIssue[] = [];
    const apiVersion = metadataAvailable ? plugin.apiVersion?.trim() || null : null;
    const declared = apiVersion ? parseMinecraftVersion(apiVersion) : null;

    if (metadataAvailable && !apiVersion) {
      issues.push({
        kind: "legacy",
        message: serverVersion
          ? `No api-version declared — check that this still works on ${serverVersion}.`
          : "No api-version declared — this is a legacy plugin.",
      });
    } else if (declared && server) {
      if (compareVersions(declared, server) < 0) {
        issues.push({
          kind: "outdated",
          message: `Hasn't been updated past ${apiVersion}; your server runs ${serverVersion}.`,
        });
      } else if (compareVersions(declared, server) > 0) {
        issues.push({
          kind: "too-new",
          message: `Targets ${apiVersion}, which is newer than your server (${serverVersion}).`,
        });
      }
    }

    const duplicateOf = duplicates.get(plugin) ?? [];
    if (duplicateOf.length > 0) {
      issues.push({
        kind: "duplicate",
        message: `Possible duplicate of ${duplicateOf.join(", ")}.`,
      });
    }

    return { plugin, apiVersion, issues };
  });

  const outdatedCount = insights.filter((entry) =>
    entry.issues.some((issue) => issue.kind === "outdated"),
  ).length;
  const legacyCount = insights.filter((entry) =>
    entry.issues.some((issue) => issue.kind === "legacy"),
  ).length;
  const tooNewCount = insights.filter((entry) =>
    entry.issues.some((issue) => issue.kind === "too-new"),
  ).length;
  const duplicateCount = insights.filter((entry) =>
    entry.issues.some((issue) => issue.kind === "duplicate"),
  ).length;

  const summary: string[] = [];
  if (!metadataAvailable) {
    summary.push("Update the ServAns plugin to enable compatibility checks.");
  }
  if (outdatedCount > 0) {
    summary.push(
      outdatedCount === 1
        ? "1 plugin is outdated"
        : `${outdatedCount} plugins are outdated`,
    );
  }
  if (tooNewCount > 0) {
    summary.push(
      tooNewCount === 1
        ? "1 plugin needs a newer server"
        : `${tooNewCount} plugins need a newer server`,
    );
  }
  if (legacyCount > 0) {
    summary.push(
      legacyCount === 1
        ? "1 plugin has no api-version"
        : `${legacyCount} plugins have no api-version`,
    );
  }
  if (duplicateCount > 0) {
    summary.push(
      duplicateCount === 1
        ? "1 possible duplicate"
        : `${duplicateCount} possible duplicates`,
    );
  }
  if (summary.length === 0) {
    summary.push(
      serverVersion
        ? `All plugins look compatible with ${serverVersion}.`
        : "All plugins declare an api-version.",
    );
  }

  return {
    insights,
    summary,
    metadataAvailable,
    outdatedCount,
    legacyCount,
    tooNewCount,
    duplicateCount,
  };
}

function parseMinecraftVersion(value: string): MinecraftVersion | null {
  const match = value.match(/(\d+)\.(\d+)/);
  if (!match) {
    return null;
  }
  return { major: Number(match[1]), minor: Number(match[2]) };
}

function compareVersions(a: MinecraftVersion, b: MinecraftVersion): number {
  if (a.major !== b.major) {
    return a.major - b.major;
  }
  return a.minor - b.minor;
}

/**
 * Groups plugins that look like two builds of the same project. Plugin names
 * are unique inside a running server, so duplicates usually show up as a name
 * variant (punctuation, a trailing version) or as the same author + project
 * metadata being reported twice.
 */
function findDuplicates(plugins: PluginRecord[]): Map<PluginRecord, string[]> {
  const groups = new Map<string, PluginRecord[]>();
  const add = (key: string, plugin: PluginRecord) => {
    if (key.length < 3) {
      return;
    }
    const group = groups.get(key);
    if (group) {
      group.push(plugin);
    } else {
      groups.set(key, [plugin]);
    }
  };

  for (const plugin of plugins) {
    add(`name:${normalizeName(plugin.name)}`, plugin);

    const author = normalizeText(plugin.author);
    const website = normalizeWebsite(plugin.website);
    if (author && website) {
      add(`project:${author}:${website}`, plugin);
    }

    const description = normalizeText(plugin.description);
    if (author && description.length >= 12) {
      add(`described:${author}:${description}`, plugin);
    }
  }

  const duplicates = new Map<PluginRecord, Set<string>>();
  for (const group of groups.values()) {
    if (group.length < 2) {
      continue;
    }
    for (const plugin of group) {
      const others = duplicates.get(plugin) ?? new Set<string>();
      for (const other of group) {
        if (other !== plugin) {
          others.add(other.name);
        }
      }
      duplicates.set(plugin, others);
    }
  }

  return new Map(
    [...duplicates].map(([plugin, names]) => [plugin, [...names].sort()]),
  );
}

/** "EssentialsX-2.21.0" and "Essentials X" both become "essentialsx". */
function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .replace(/\d+$/, "");
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function normalizeWebsite(value: string): string {
  return value
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}
