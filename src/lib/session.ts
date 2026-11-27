import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { verifySessionToken } from "./auth";

export const FREE_SERVER_LIMIT = 3;

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin" | string;
  created_at: number;
};

export async function findUserById(id: string): Promise<SessionUser | null> {
  const db = await getDb();
  const row = await db
    .collection("users")
    .findOne({ id }, { projection: { _id: 0, id: 1, email: 1, name: 1, role: 1, created_at: 1 } });
  return (row as SessionUser | null) ?? null;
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
    created_at: Number(row.created_at),
    password_hash: String(row.password_hash),
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const userId = verifySessionToken(store.get("servans_session")?.value);
  if (!userId) {
    return null;
  }
  return findUserById(userId);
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

export function serverLimit(user: Pick<SessionUser, "role">): number {
  return isAdmin(user) ? Number.POSITIVE_INFINITY : FREE_SERVER_LIMIT;
}

export function limitLabel(user: Pick<SessionUser, "role">): string {
  return isAdmin(user) ? "Unlimited" : `${FREE_SERVER_LIMIT} servers`;
}
