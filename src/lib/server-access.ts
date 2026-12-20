/** Server sections that can be shared with other accounts. */
export const SERVER_SECTIONS = [
  "overview",
  "history",
  "worlds",
  "players",
  "geolocations",
  "plugins",
] as const;

export type ServerSection = (typeof SERVER_SECTIONS)[number];

export const SERVER_SECTION_INFO: Record<
  ServerSection,
  { label: string; description: string }
> = {
  overview: {
    label: "Overview",
    description: "Live players, TPS, memory, CPU, disk, uptime and alert status.",
  },
  history: {
    label: "History",
    description: "Charts for TPS, players, memory, CPU, disk and MSPT over time.",
  },
  worlds: {
    label: "Worlds",
    description: "Loaded worlds with chunks, entities and players.",
  },
  players: {
    label: "Players",
    description: "Online players, profiles, playtime, growth, retention and IPs.",
  },
  geolocations: {
    label: "Geolocations",
    description: "A world map and country leaderboard of where players connect from.",
  },
  plugins: {
    label: "Plugins",
    description: "Installed plugins, versions and metadata.",
  },
};

export const DEFAULT_SERVER_SHARE_SECTIONS: ServerSection[] = [...SERVER_SECTIONS];

/** Maximum number of active (unused, unexpired) invite links per server. */
export const MAX_ACTIVE_INVITES = 4;

export type ServerShare = {
  user_id: string;
  email: string;
  name: string;
  permissions: ServerSection[];
  created_at: number;
};

export type ServerAccess = {
  canManage: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  shared: boolean;
  permissions: ServerSection[];
};

export function isServerSection(value: unknown): value is ServerSection {
  return typeof value === "string" && (SERVER_SECTIONS as readonly string[]).includes(value);
}

export function normalizeServerSections(value: unknown): ServerSection[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<ServerSection>();
  for (const item of value) {
    if (isServerSection(item)) {
      seen.add(item);
    }
  }
  return SERVER_SECTIONS.filter((section) => seen.has(section));
}

export function normalizeServerShares(value: unknown): ServerShare[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const shares: ServerShare[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const row = item as Record<string, unknown>;
    const userId = typeof row.user_id === "string" ? row.user_id : "";
    const email = typeof row.email === "string" ? row.email : "";
    if (!userId || !email) {
      continue;
    }
    const permissions = normalizeServerSections(row.permissions);
    shares.push({
      user_id: userId,
      email,
      name: typeof row.name === "string" ? row.name : email,
      permissions: permissions.length > 0 ? permissions : ["overview"],
      created_at: Number(row.created_at) || 0,
    });
  }
  return shares;
}

export function getServerAccess(
  server: { user_id: string; shares?: ServerShare[] },
  user: { id: string; role: string; owner?: boolean },
): ServerAccess | null {
  if (server.user_id === user.id) {
    return {
      canManage: true,
      isOwner: true,
      isAdmin: false,
      shared: false,
      permissions: [...SERVER_SECTIONS],
    };
  }
  if (user.role === "admin" || user.owner === true) {
    return {
      canManage: true,
      isOwner: false,
      isAdmin: true,
      shared: false,
      permissions: [...SERVER_SECTIONS],
    };
  }
  const share = (server.shares ?? []).find((candidate) => candidate.user_id === user.id);
  if (!share) {
    return null;
  }
  const permissions = normalizeServerSections(share.permissions);
  return {
    canManage: false,
    isOwner: false,
    isAdmin: false,
    shared: true,
    permissions: permissions.length > 0 ? permissions : ["overview"],
  };
}

export function canViewSection(access: ServerAccess | null, section: ServerSection): boolean {
  return Boolean(access && access.permissions.includes(section));
}

/** The first section a viewer can open, used when Overview is not shared. */
export function landingSection(access: ServerAccess | null): ServerSection {
  return SERVER_SECTIONS.find((section) => canViewSection(access, section)) ?? "overview";
}

export function serverSectionPath(serverId: string, section: ServerSection): string {
  return section === "overview"
    ? `/dashboard/servers/${serverId}`
    : `/dashboard/servers/${serverId}/${section}`;
}
