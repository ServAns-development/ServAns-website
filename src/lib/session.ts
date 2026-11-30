import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { isOwnerEmail, verifySessionToken } from "./auth";

/** Servers included with the free plan. Premium and staff accounts are not capped. */
export const PLAN_SERVER_LIMIT = 3;
/** People a Free account can invite to each server. Premium and staff are not capped. */
export const PLAN_INVITE_LIMIT = 2;
export const PREMIUM_PRICE = "$4.99";

export type Plan = "free" | "premium";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin" | string;
  plan: Plan | string;
  owner: boolean;
  password_changed_at: number;
  created_at: number;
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
        password_changed_at: 1,
        created_at: 1,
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
    owner: isOwnerEmail(String(row.email)),
    password_changed_at: Number(row.password_changed_at) || 0,
    created_at: Number(row.created_at),
  };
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
    owner: isOwnerEmail(String(row.email)),
    password_changed_at: Number(row.password_changed_at) || 0,
    created_at: Number(row.created_at),
    password_hash: String(row.password_hash),
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const session = verifySessionToken(store.get("servans_session")?.value);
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

export function isAdmin(user: Pick<SessionUser, "role"> | null | undefined): boolean {
  return user?.role === "admin";
}

export function isPremium(user: Pick<SessionUser, "plan"> | null | undefined): boolean {
  return user?.plan === "premium";
}

export function serverLimit(user: Pick<SessionUser, "role" | "plan">): number {
  return isAdmin(user) || isPremium(user) ? Number.POSITIVE_INFINITY : PLAN_SERVER_LIMIT;
}

export function limitLabel(user: Pick<SessionUser, "role" | "plan">): string {
  return isAdmin(user) || isPremium(user) ? "No limit" : `${PLAN_SERVER_LIMIT} servers`;
}

/** Invite limit per server, or Infinity for Premium and staff. */
export function inviteLimit(user: Pick<SessionUser, "role" | "plan">): number {
  return isAdmin(user) || isPremium(user) ? Number.POSITIVE_INFINITY : PLAN_INVITE_LIMIT;
}
