import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { isOwnerEmail, SESSION_COOKIE_NAME, verifySessionToken } from "./auth";

/** Servers included with the free plan. Premium and staff accounts are not capped. */
export const PLAN_SERVER_LIMIT = 3;
/** Networks included with the free plan. Premium and staff accounts are not capped. */
export const PLAN_NETWORK_LIMIT = 1;
/** People a Free account can invite to each server. Premium and staff are not capped. */
export const PLAN_INVITE_LIMIT = 2;
export const PREMIUM_PRICE = "€4.99";

export type Plan = "free" | "premium";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin" | string;
  plan: Plan | string;
  /** Timestamp when a Premium trial ends; 0 for permanent Premium or Free. */
  premium_until: number;
  owner: boolean;
  password_changed_at: number;
  created_at: number;
  /** False only for self-registered accounts that have not confirmed their email. */
  email_verified: boolean;
  /** False for accounts created through Google that have not set a password yet. */
  has_password: boolean;
};

function normalizePlan(value: unknown): Plan {
  return value === "premium" ? "premium" : "free";
}

export async function findUserById(id: string): Promise<SessionUser | null> {
  const db = await getDb();
  const row = await db.collection("users").findOne(
    { id },
    {
      projection: {
        _id: 0,
        id: 1,
        email: 1,
        name: 1,
        role: 1,
        plan: 1,
        premium_until: 1,
        password_changed_at: 1,
        created_at: 1,
        email_verified: 1,
        password_hash: 1,
      },
    },
  );
  if (!row) {
    return null;
  }
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role),
    plan: normalizePlan(row.plan),
    premium_until: Number(row.premium_until) || 0,
    owner: isOwnerEmail(String(row.email)),
    password_changed_at: Number(row.password_changed_at) || 0,
    created_at: Number(row.created_at),
    // Accounts created before email confirmation existed are trusted.
    email_verified: row.email_verified !== false,
    has_password: Boolean(row.password_hash),
  };
}

/** Whether each account has Premium-level access (Premium plan or staff). */
export async function premiumStatusForUsers(ids: string[]): Promise<Map<string, boolean>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const status = new Map<string, boolean>();
  if (unique.length === 0) {
    return status;
  }
  const db = await getDb();
  const rows = await db
    .collection("users")
    .find(
      { id: { $in: unique } },
      { projection: { _id: 0, id: 1, email: 1, role: 1, plan: 1, premium_until: 1 } },
    )
    .toArray();
  for (const row of rows) {
    const account = {
      role: String(row.role),
      plan: normalizePlan(row.plan),
      premium_until: Number(row.premium_until) || 0,
    };
    const owner = isOwnerEmail(String(row.email));
    status.set(String(row.id), owner || account.role === "admin" || isPremium(account));
  }
  return status;
}

export async function findUserByEmail(
  email: string,
): Promise<(SessionUser & { password_hash: string }) | null> {
  const db = await getDb();
  const row = await db.collection("users").findOne({ email: email.trim().toLowerCase() });
  if (!row) {
    return null;
  }
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role),
    plan: normalizePlan(row.plan),
    premium_until: Number(row.premium_until) || 0,
    owner: isOwnerEmail(String(row.email)),
    password_changed_at: Number(row.password_changed_at) || 0,
    created_at: Number(row.created_at),
    email_verified: row.email_verified !== false,
    has_password: typeof row.password_hash === "string" && row.password_hash.length > 0,
    password_hash: typeof row.password_hash === "string" ? row.password_hash : "",
  };
}

export type LoginLookup =
  | { status: "found"; user: SessionUser & { password_hash: string } }
  | { status: "ambiguous" }
  | { status: "missing" };

/**
 * Accepts either an email address or an account name. Names are matched
 * case-insensitively; if more than one account shares a name, the caller must
 * fall back to the email address so the login stays unambiguous.
 */
export async function findUserByLogin(identifier: string): Promise<LoginLookup> {
  const value = identifier.trim();
  if (!value) {
    return { status: "missing" };
  }

  const byEmail = await findUserByEmail(value.toLowerCase());
  if (byEmail) {
    return { status: "found", user: byEmail };
  }

  const db = await getDb();
  const rows = await db
    .collection("users")
    .find({ name: value }, { collation: { locale: "en", strength: 2 } })
    .limit(2)
    .toArray();
  if (rows.length === 0) {
    return { status: "missing" };
  }
  if (rows.length > 1) {
    return { status: "ambiguous" };
  }

  const row = rows[0];
  return {
    status: "found",
    user: {
      id: String(row.id),
      email: String(row.email),
      name: String(row.name),
      role: String(row.role),
      plan: normalizePlan(row.plan),
      premium_until: Number(row.premium_until) || 0,
      owner: isOwnerEmail(String(row.email)),
      password_changed_at: Number(row.password_changed_at) || 0,
      created_at: Number(row.created_at),
      email_verified: row.email_verified !== false,
      has_password: typeof row.password_hash === "string" && row.password_hash.length > 0,
      password_hash: typeof row.password_hash === "string" ? row.password_hash : "",
    },
  };
}

/** Whether a display name is already used, compared case-insensitively. */
export async function isNameTaken(name: string, excludeUserId?: string): Promise<boolean> {
  const trimmed = name.trim();
  if (!trimmed) {
    return false;
  }
  const db = await getDb();
  const filter: Record<string, unknown> = { name: trimmed };
  if (excludeUserId) {
    filter.id = { $ne: excludeUserId };
  }
  const count = await db.collection("users").countDocuments(filter, {
    collation: { locale: "en", strength: 2 },
  });
  return count > 0;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const session = verifySessionToken(store.get(SESSION_COOKIE_NAME)?.value);
  if (!session) {
    return null;
  }
  const user = await findUserById(session.userId);
  if (!user) {
    return null;
  }
  // A password reset bumps password_changed_at, which invalidates older tokens.
  if (user.password_changed_at !== session.passwordChangedAt) {
    return null;
  }
  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAdmin(user)) {
    redirect("/dashboard");
  }
  return user;
}

/**
 * Owner-only sections (finance, billing and other company-level data) are
 * restricted to accounts listed in ADMIN_EMAILS, not every staff member.
 */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.owner) {
    redirect("/admin");
  }
  return user;
}

export function isAdmin(
  user: (Pick<SessionUser, "role"> & { owner?: boolean }) | null | undefined,
): boolean {
  // Instance owners (ADMIN_EMAILS) always count as staff, even if their stored
  // role has not been upgraded to "admin" yet.
  return user?.role === "admin" || user?.owner === true;
}

export function isPremium(
  user: Pick<SessionUser, "plan" | "premium_until"> | null | undefined,
): boolean {
  if (user?.plan !== "premium") {
    return false;
  }
  const until = user.premium_until ?? 0;
  return until === 0 || until > Date.now();
}

/** Whether the account has a time-limited Premium grant. */
export function isPremiumTrial(
  user: Pick<SessionUser, "plan" | "premium_until"> | null | undefined,
): boolean {
  return isPremium(user) && (user?.premium_until ?? 0) > 0;
}

export function serverLimit(
  user: Pick<SessionUser, "role" | "plan" | "premium_until">,
): number {
  return isAdmin(user) || isPremium(user) ? Number.POSITIVE_INFINITY : PLAN_SERVER_LIMIT;
}

export function limitLabel(user: Pick<SessionUser, "role" | "plan" | "premium_until">): string {
  return isAdmin(user) || isPremium(user) ? "No limit" : `${PLAN_SERVER_LIMIT} servers`;
}

export function networkLimit(
  user: Pick<SessionUser, "role" | "plan" | "premium_until">,
): number {
  return isAdmin(user) || isPremium(user) ? Number.POSITIVE_INFINITY : PLAN_NETWORK_LIMIT;
}

/** Invite limit per server, or Infinity for Premium and staff. */
export function inviteLimit(user: Pick<SessionUser, "role" | "plan" | "premium_until">): number {
  return isAdmin(user) || isPremium(user) ? Number.POSITIVE_INFINITY : PLAN_INVITE_LIMIT;
}
