import { isAdmin, isPremium, type SessionUser } from "./session";

/**
 * Discord role sync.
 *
 * Roles are managed by a bot that is already in the guild. Each tier maps to one
 * or more role IDs from the environment; the sync adds roles the account qualifies
 * for and removes the ones it no longer does. Only the IDs listed here are touched,
 * so hand-assigned roles are left alone.
 */

const DISCORD_API = "https://discord.com/api/v10";

export type RoleSyncResult = {
  added: string[];
  removed: string[];
};

export class DiscordRoleError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "DiscordRoleError";
    this.status = status;
  }
}

function roleIds(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => /^\d{5,25}$/.test(entry));
}

export function discordRoleSyncConfigured(): boolean {
  return Boolean(
    botToken() && guildId() && managedRoleIds().length > 0,
  );
}

export function managedRoleIds(): string[] {
  return Array.from(new Set(roleIds(process.env.DISCORD_ROLE_PREMIUM_IDS)));
}

function botToken(): string {
  return (process.env.DISCORD_TOKEN || process.env.DISCORD_BOT_TOKEN || "").trim();
}

function guildId(): string {
  return (process.env.DISCORD_GUILD_ID ?? "").trim();
}

function rolesFor(user: Pick<SessionUser, "role" | "plan" | "premium_until">): string[] {
  return isAdmin(user) || isPremium(user)
    ? roleIds(process.env.DISCORD_ROLE_PREMIUM_IDS)
    : [];
}

type DiscordGuildRole = {
  id: string;
  name: string;
};

type DiscordMember = {
  roles?: string[];
};

async function discordRequest<T>(
  path: string,
  init: { method: string } = { method: "GET" },
): Promise<T> {
  const response = await fetch(`${DISCORD_API}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bot ${botToken()}`,
      "User-Agent": "ServAns (https://github.com/ServAns-development, 1.0.0)",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    const detail = body?.message ?? response.statusText;
    if (response.status === 404) {
      throw new DiscordRoleError(
        "You are not a member of the ServAns Discord server yet. Join the server and try again.",
        404,
      );
    }
    if (response.status === 403) {
      throw new DiscordRoleError(
        "The Discord bot cannot manage your roles. Ask an owner to check its Manage Roles permission and role position.",
        403,
      );
    }
    if (response.status === 401) {
      throw new DiscordRoleError("The Discord bot token is invalid or has expired.", 500);
    }
    throw new DiscordRoleError(`Discord rejected the role update: ${detail}`, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

/**
 * Adds the roles the account qualifies for and removes stale managed roles.
 * `discordId` must come from the signed-in account's stored connection.
 */
export async function syncDiscordRoles(
  discordId: string,
  user: Pick<SessionUser, "role" | "plan" | "premium_until">,
): Promise<RoleSyncResult> {
  if (!discordRoleSyncConfigured()) {
    throw new DiscordRoleError(
      "Role sync is not configured. Set DISCORD_TOKEN, DISCORD_GUILD_ID and the role ID variables.",
      503,
    );
  }
  if (!/^\d{5,25}$/.test(discordId)) {
    throw new DiscordRoleError("The linked Discord account is invalid. Reconnect Discord.");
  }

  const guild = guildId();
  const wanted = new Set(rolesFor(user));
  const managed = new Set(managedRoleIds());

  const [member, roles] = await Promise.all([
    discordRequest<DiscordMember>(`/guilds/${guild}/members/${discordId}`),
    discordRequest<DiscordGuildRole[]>(`/guilds/${guild}/roles`),
  ]);

  const current = new Set(member.roles ?? []);
  const toAdd = Array.from(wanted).filter((id) => !current.has(id));
  const toRemove = Array.from(current).filter((id) => managed.has(id) && !wanted.has(id));

  if (toAdd.length === 0 && toRemove.length === 0) {
    return { added: [], removed: [] };
  }

  await Promise.all([
    ...toAdd.map((id) =>
      discordRequest<void>(`/guilds/${guild}/members/${discordId}/roles/${id}`, { method: "PUT" }),
    ),
    ...toRemove.map((id) =>
      discordRequest<void>(`/guilds/${guild}/members/${discordId}/roles/${id}`, {
        method: "DELETE",
      }),
    ),
  ]);

  const names = new Map(roles.map((role) => [role.id, role.name]));
  const label = (id: string) => names.get(id) ?? id;
  return {
    added: toAdd.map(label),
    removed: toRemove.map(label),
  };
}
