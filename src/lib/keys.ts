import { createHash, randomBytes } from "node:crypto";

export const KEY_PREFIX = "svk_";
export const NETWORK_KEY_PREFIX = "svn_";

export function generateServerKey(): string {
  return KEY_PREFIX + randomBytes(30).toString("base64url");
}

export function generateNetworkKey(): string {
  return NETWORK_KEY_PREFIX + randomBytes(30).toString("base64url");
}

export function hashServerKey(key: string): string {
  return createHash("sha256").update(key.trim()).digest("hex");
}

export function keyDisplayPrefix(key: string): string {
  return key.slice(0, 12);
}

export function newId(): string {
  return randomBytes(12).toString("base64url");
}
