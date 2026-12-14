import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

export const SESSION_COOKIE_NAME = "servans_session";
export const ACCOUNTS_COOKIE_NAME = "servans_accounts";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
/** Longest password accepted anywhere (registration, reset and sign-in). */
export const MAX_PASSWORD_LENGTH = 200;

const scryptAsync = promisify(scrypt) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
) => Promise<Buffer>;

function secret(): string {
  const value = process.env.SESSION_SECRET?.trim();
  if (value) {
    return value;
  }
  if (process.env.NODE_ENV === "production") {
    // Fail closed: the development fallback is public, so using it in production
    // would let anyone forge a session for any account.
    throw new Error("SESSION_SECRET is not set. Refusing to sign sessions with the development secret.");
  }
  return "servans-local-development-secret-change-me";
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, expected] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !expected) {
    return false;
  }
  const actual = await scryptAsync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  if (actual.length !== expectedBuffer.length) {
    return false;
  }
  return timingSafeEqual(actual, expectedBuffer);
}

export function createSessionToken(userId: string, passwordChangedAt = 0): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      pwd: passwordChangedAt,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    }),
  ).toString("base64url");
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export type VerifiedSession = {
  userId: string;
  passwordChangedAt: number;
};

export function verifySessionToken(token: string | undefined | null): VerifiedSession | null {
  if (!token) {
    return null;
  }
  const [payload, signature] = token.split(".");
  if (!payload || !signature) {
    return null;
  }
  const expected = sign(payload);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid?: unknown;
      pwd?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.uid !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      userId: parsed.uid,
      // Tokens issued before password versioning have no `pwd` claim.
      passwordChangedAt: typeof parsed.pwd === "number" ? parsed.pwd : 0,
    };
  } catch {
    return null;
  }
}

export function cookieSecure(): boolean {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    return appUrl.startsWith("https://");
  }
  return process.env.NODE_ENV === "production";
}

export function sessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function accountsCookieOptions() {
  return {
    name: ACCOUNTS_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase());
}

/**
 * ADMIN_EMAILS defines the instance owner(s). Their admin role is enforced on
 * every sign in and cannot be removed from the admin UI.
 */
export function isOwnerEmail(email: string): boolean {
  return isAdminEmail(email);
}
