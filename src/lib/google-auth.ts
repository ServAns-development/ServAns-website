import { randomBytes } from "node:crypto";
import { getDb, isDuplicateKeyError } from "./db";
import { isAdminEmail } from "./auth";
import { isNameTaken } from "./session";
import { newId } from "./keys";

export type GoogleIdentity = {
  /** Stable Google account identifier ("sub" claim). */
  sub: string;
  email: string;
  name: string;
};

export type GoogleSignInResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "conflict" };

function cleanName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

/** Picks a display name that does not collide with another account. */
async function uniqueDisplayName(raw: string, excludeUserId?: string): Promise<string> {
  const base = cleanName(raw) || "Player";
  if (!(await isNameTaken(base, excludeUserId))) {
    return base;
  }
  for (let suffixNumber = 2; suffixNumber <= 99; suffixNumber += 1) {
    const suffix = ` ${suffixNumber}`;
    const candidate = `${base.slice(0, 60 - suffix.length).trimEnd()}${suffix}`;
    if (!(await isNameTaken(candidate, excludeUserId))) {
      return candidate;
    }
  }
  return `${base.slice(0, 50).trimEnd()} ${randomBytes(4).toString("hex")}`;
}

/**
 * Finds or creates the ServAns account for a Google identity whose email
 * Google has already confirmed.
 *
 * - A returning Google user is matched by their immutable Google id.
 * - An existing email/password account with the same verified email is linked.
 * - A still-unconfirmed self-registration with the same email is replaced by
 *   the Google identity: whoever typed that address never proved they own it,
 *   so its password and name must not survive the takeover.
 * - Otherwise a new verified account is created.
 */
export async function resolveGoogleUser(
  identity: GoogleIdentity,
  attempt = 0,
): Promise<GoogleSignInResult> {
  const db = await getDb();
  const users = db.collection("users");

  const linked = await users.findOne(
    { google_id: identity.sub },
    { projection: { _id: 0, id: 1 } },
  );
  if (linked) {
    return { ok: true, userId: String(linked.id) };
  }

  const existing = await users.findOne({ email: identity.email });
  if (existing) {
    const existingId = String(existing.id);
    const existingGoogleId =
      typeof existing.google_id === "string" ? existing.google_id : "";
    if (existingGoogleId && existingGoogleId !== identity.sub) {
      return { ok: false, reason: "conflict" };
    }

    const pending = existing.email_verified === false;
    const $set: Record<string, unknown> = {
      google_id: identity.sub,
      email_verified: true,
      email_verified_at: Date.now(),
    };
    if (pending) {
      // Reset credentials and identity of an unconfirmed signup so a squatter
      // who registered this address cannot sign in with a password they chose.
      $set.password_hash = "";
      $set.password_changed_at = Date.now();
      $set.name = await uniqueDisplayName(
        identity.name || identity.email.split("@")[0],
        existingId,
      );
      if (isAdminEmail(identity.email) && existing.role !== "admin") {
        $set.role = "admin";
      }
    } else if (isAdminEmail(identity.email) && existing.role !== "admin") {
      $set.role = "admin";
    }

    const filter = existingGoogleId
      ? { id: existingId, google_id: existingGoogleId }
      : {
          id: existingId,
          $or: [{ google_id: { $exists: false } }, { google_id: "" }],
        };
    const updated = await users.updateOne(filter, {
      $set,
      $unset: { unverified_expires_at: "" },
    });
    if (updated.matchedCount === 0) {
      if (attempt < 3) {
        return resolveGoogleUser(identity, attempt + 1);
      }
      return { ok: false, reason: "conflict" };
    }
    await db.collection("email_verifications").deleteMany({ user_id: existingId });
    return { ok: true, userId: existingId };
  }

  for (let tries = 0; tries < 5; tries += 1) {
    const id = newId();
    const name = await uniqueDisplayName(identity.name || identity.email.split("@")[0]);
    try {
      await users.insertOne({
        id,
        email: identity.email,
        name,
        password_hash: "",
        role: isAdminEmail(identity.email) ? "admin" : "user",
        plan: "free",
        created_at: Date.now(),
        email_verified: true,
        email_verified_at: Date.now(),
        google_id: identity.sub,
      });
      return { ok: true, userId: id };
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
      // Another request may have created/linked this identity or email first.
      const raced = await users.findOne(
        { $or: [{ google_id: identity.sub }, { email: identity.email }] },
        { projection: { _id: 0, id: 1 } },
      );
      if (raced) {
        if (attempt < 3) {
          return resolveGoogleUser(identity, attempt + 1);
        }
        return { ok: false, reason: "conflict" };
      }
      // Otherwise the generated display name collided; try again with a fresh one.
    }
  }
  return { ok: false, reason: "conflict" };
}
