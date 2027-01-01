import { getDb, isDuplicateKeyError } from "./db";
import {
  ADDON_LIMITS,
  AddonValidationError,
  addonSlug,
  normalizeAddonDataPush,
  normalizeAddonDefinition,
  tabToSummary,
  toAddonRecord,
  type AddonRecord,
  type AddonTabLookup,
  type AddonTabSummary,
} from "./addons-shared";

export { AddonValidationError } from "./addons-shared";

const COLLECTION = "server_addons";

type AddonDoc = Record<string, unknown>;

function readAddon(doc: AddonDoc | null): AddonRecord | null {
  return doc ? toAddonRecord(doc) : null;
}

/**
 * Registers an addon or updates an existing one for a server.
 * Tabs that omit `blocks` keep their previously pushed data.
 */
export async function registerAddon(serverId: string, payload: unknown): Promise<AddonRecord> {
  const db = await getDb();
  const col = db.collection<AddonDoc>(COLLECTION);

  const root =
    payload && typeof payload === "object" && !Array.isArray(payload) && "addon" in payload
      ? (payload as { addon?: unknown }).addon
      : payload;
  const rawId =
    root && typeof root === "object" && !Array.isArray(root)
      ? ((root as Record<string, unknown>).id ??
        (root as Record<string, unknown>).addonId ??
        (root as Record<string, unknown>).slug)
      : undefined;
  const candidateId = addonSlug(rawId);
  const existingDoc = candidateId
    ? await col.findOne({ server_id: serverId, addon_id: candidateId })
    : null;
  const existing = readAddon(existingDoc);

  const record = normalizeAddonDefinition(payload, existing, Date.now());
  record.server_id = serverId;

  if (!existing) {
    const count = await col.countDocuments({ server_id: serverId });
    if (count >= ADDON_LIMITS.addonsPerServer) {
      throw new AddonValidationError(
        `This server already has the maximum of ${ADDON_LIMITS.addonsPerServer} addons`,
      );
    }
  }

  const filter = { server_id: serverId, addon_id: record.addon_id };
  try {
    await col.updateOne(filter, { $set: record }, { upsert: true });
  } catch (error) {
    // Two simultaneous registrations can race on the unique index; retry the update.
    if (!isDuplicateKeyError(error)) {
      throw error;
    }
    await col.updateOne(filter, { $set: record });
  }
  return record;
}

export type AddonPushResult =
  | { ok: true; updatedAt: number }
  | { ok: false; error: "not_found" | "tab_not_found"; message: string };

/** Replaces the block payload of one declared tab. */
export async function pushAddonData(
  serverId: string,
  payload: unknown,
): Promise<AddonPushResult> {
  const { addonId, tabId, blocks } = normalizeAddonDataPush(payload);
  const db = await getDb();
  const col = db.collection<AddonDoc>(COLLECTION);
  const existingDoc = await col.findOne({ server_id: serverId, addon_id: addonId });
  if (!existingDoc) {
    return {
      ok: false,
      error: "not_found",
      message: `Addon '${addonId}' is not registered for this server. Register it with POST /api/addons first.`,
    };
  }
  const existing = toAddonRecord(existingDoc);
  if (!existing.tabs.some((tab) => tab.id === tabId)) {
    return {
      ok: false,
      error: "tab_not_found",
      message: `Tab '${tabId}' is not declared by addon '${addonId}'. Declare it in POST /api/addons first.`,
    };
  }
  const now = Date.now();
  await col.updateOne(
    { server_id: serverId, addon_id: addonId, "tabs.id": tabId },
    {
      $set: {
        "tabs.$.blocks": blocks,
        "tabs.$.updated_at": now,
        updated_at: now,
        last_seen_at: now,
      },
    },
  );
  return { ok: true, updatedAt: now };
}

export async function listAddons(serverId: string): Promise<AddonRecord[]> {
  const db = await getDb();
  const rows = await db
    .collection<AddonDoc>(COLLECTION)
    .find({ server_id: serverId })
    .sort({ updated_at: -1 })
    .toArray();
  return rows.map((row) => toAddonRecord(row));
}

export async function getAddon(serverId: string, addonId: string): Promise<AddonRecord | null> {
  const db = await getDb();
  const row = await db
    .collection<AddonDoc>(COLLECTION)
    .findOne({ server_id: serverId, addon_id: addonSlug(addonId) });
  return readAddon(row);
}

export async function getAddonTab(
  serverId: string,
  addonId: string,
  tabId: string,
): Promise<AddonTabLookup | null> {
  const addon = await getAddon(serverId, addonId);
  if (!addon) {
    return null;
  }
  const slug = addonSlug(tabId);
  const tab = addon.tabs.find((candidate) => candidate.id === slug);
  return tab ? { addon, tab } : null;
}

export async function deleteAddon(serverId: string, addonId: string): Promise<boolean> {
  const db = await getDb();
  const result = await db
    .collection<AddonDoc>(COLLECTION)
    .deleteOne({ server_id: serverId, addon_id: addonSlug(addonId) });
  return result.deletedCount > 0;
}

function flattenTabs(addons: AddonRecord[]): AddonTabSummary[] {
  const tabs: AddonTabSummary[] = [];
  for (const addon of addons) {
    for (const tab of addon.tabs) {
      tabs.push(tabToSummary(addon, tab));
    }
  }
  return tabs.sort(
    (a, b) =>
      a.order - b.order ||
      a.addonName.localeCompare(b.addonName) ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  );
}

export async function listAddonTabsForServer(serverId: string): Promise<AddonTabSummary[]> {
  return flattenTabs(await listAddons(serverId));
}

/** Sidebar data for several servers in one query. */
export async function listAddonTabSummariesForServers(
  serverIds: string[],
): Promise<Record<string, AddonTabSummary[]>> {
  const result: Record<string, AddonTabSummary[]> = {};
  if (serverIds.length === 0) {
    return result;
  }
  const db = await getDb();
  const rows = await db
    .collection<AddonDoc>(COLLECTION)
    .find({ server_id: { $in: serverIds } })
    .toArray();
  const grouped = new Map<string, AddonRecord[]>();
  for (const row of rows) {
    const addon = toAddonRecord(row);
    const list = grouped.get(addon.server_id) ?? [];
    list.push(addon);
    grouped.set(addon.server_id, list);
  }
  for (const [serverId, addons] of grouped) {
    result[serverId] = flattenTabs(addons);
  }
  return result;
}
