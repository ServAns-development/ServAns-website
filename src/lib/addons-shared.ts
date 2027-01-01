import { SERVER_SECTIONS, type ServerSection } from "./server-access";

/**
 * Addons let third-party plugins add their own tabs to a server's dashboard.
 *
 * The schema is intentionally presentation-oriented: an addon declares tabs
 * (title, icon, order, which sharing section controls visibility) and fills
 * them with a small set of typed blocks (stats, tables, lists, bars, ...).
 * Everything is plain JSON so any language or plugin can push it with the
 * server key. Server-side normalisation clamps sizes and drops unknown block
 * types so a misbehaving addon cannot bloat the database or break the page.
 */

export const ADDON_LIMITS = {
  addonsPerServer: 20,
  tabsPerAddon: 12,
  blocksPerTab: 32,
  maxBodyBytes: 256 * 1024,
  itemsPerBlock: 200,
  rowsPerTable: 300,
  columnsPerTable: 12,
  textLength: 4000,
  titleLength: 80,
  descriptionLength: 300,
  cellLength: 300,
  linksPerBlock: 40,
} as const;

export const ADDON_TONES = ["default", "accent", "good", "warn", "bad"] as const;
export type AddonTone = (typeof ADDON_TONES)[number];

export class AddonValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AddonValidationError";
  }
}

export type AddonStatItem = {
  label: string;
  value: string;
  hint?: string;
  tone?: AddonTone;
};

export type AddonKeyValueItem = {
  label: string;
  value: string;
  hint?: string;
  tone?: AddonTone;
};

export type AddonTableColumn = {
  key: string;
  label: string;
  align: "left" | "center" | "right";
};

export type AddonTableBlock = {
  type: "table";
  title?: string;
  subtitle?: string;
  columns: AddonTableColumn[];
  rows: Array<Record<string, string>>;
  empty?: string;
};

export type AddonListItem = {
  title: string;
  subtitle?: string;
  value?: string;
  tone?: AddonTone;
  href?: string;
  icon?: string;
};

export type AddonProgressItem = {
  label: string;
  value: number;
  max: number;
  unit?: string;
  hint?: string;
  tone?: AddonTone;
};

export type AddonBarItem = {
  label: string;
  value: number;
  value2?: number;
  tone?: AddonTone;
  hint?: string;
};

export type AddonBadgeItem = {
  label: string;
  tone?: AddonTone;
};

export type AddonLinkItem = {
  label: string;
  href: string;
  description?: string;
};

export type AddonBlock =
  | { type: "stats"; title?: string; subtitle?: string; items: AddonStatItem[] }
  | { type: "keyvalue"; title?: string; subtitle?: string; items: AddonKeyValueItem[] }
  | { type: "text"; title?: string; subtitle?: string; text: string }
  | AddonTableBlock
  | { type: "list"; title?: string; subtitle?: string; items: AddonListItem[] }
  | { type: "progress"; title?: string; subtitle?: string; items: AddonProgressItem[] }
  | { type: "bars"; title?: string; subtitle?: string; items: AddonBarItem[] }
  | { type: "badges"; title?: string; subtitle?: string; items: AddonBadgeItem[] }
  | { type: "links"; title?: string; subtitle?: string; items: AddonLinkItem[] }
  | { type: "json"; title?: string; subtitle?: string; data: unknown }
  | { type: "heading"; title: string; subtitle?: string }
  | { type: "divider" };

export type AddonTabDefinition = {
  id: string;
  title: string;
  icon: string;
  description: string;
  order: number;
  /** Sharing section that controls who can see this tab. */
  section: ServerSection;
  /** When true, only the owner / staff who can manage the server see the tab. */
  manageOnly: boolean;
  /** 0 disables automatic browser refresh; otherwise 10 to 3600 seconds. */
  refreshSeconds: number;
  badge: string | null;
  blocks: AddonBlock[];
  updated_at: number | null;
};

export type AddonRecord = {
  server_id: string;
  addon_id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  website: string;
  icon: string;
  tabs: AddonTabDefinition[];
  created_at: number;
  updated_at: number;
  last_seen_at: number;
};

/** Lightweight tab info used to build sidebar navigation. */
export type AddonTabSummary = {
  addonId: string;
  addonName: string;
  id: string;
  title: string;
  icon: string;
  description: string;
  order: number;
  section: ServerSection;
  manageOnly: boolean;
  badge: string | null;
  refreshSeconds: number;
  hasData: boolean;
  updatedAt: number | null;
};

export type AddonTabLookup = {
  addon: AddonRecord;
  tab: AddonTabDefinition;
};

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function trimText(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function cell(value: unknown): string {
  if (typeof value === "string") {
    return value.slice(0, ADDON_LIMITS.cellLength);
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (value === null || value === undefined) {
    return "";
  }
  try {
    return JSON.stringify(value).slice(0, ADDON_LIMITS.cellLength);
  } catch {
    return "";
  }
}

function finiteNumber(value: unknown, fallback: number, min: number, max: number): number {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, parsed));
}

/** Lowercase slug for addon and tab ids. Returns an empty string when invalid. */
export function addonSlug(value: unknown, max = 40): string {
  if (typeof value !== "string") {
    return "";
  }
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
  return slug;
}

function iconName(value: unknown): string {
  const icon = addonSlug(value, 32);
  return icon || "puzzle";
}

/** Accepts absolute http(s) URLs and dashboard-relative paths only. */
export function safeAddonHref(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const href = value.trim().slice(0, 500);
  if (!href) {
    return undefined;
  }
  if (href.startsWith("/") && !href.startsWith("//")) {
    return href;
  }
  if (/^https?:\/\//i.test(href)) {
    return href;
  }
  return undefined;
}

const TONE_ALIASES: Record<string, AddonTone> = {
  default: "default",
  neutral: "default",
  none: "default",
  accent: "accent",
  info: "accent",
  primary: "accent",
  good: "good",
  positive: "good",
  success: "good",
  ok: "good",
  up: "good",
  warn: "warn",
  warning: "warn",
  medium: "warn",
  bad: "bad",
  danger: "bad",
  error: "bad",
  critical: "bad",
  down: "bad",
  high: "bad",
};

export function normalizeAddonTone(value: unknown): AddonTone {
  if (typeof value !== "string") {
    return "default";
  }
  return TONE_ALIASES[value.trim().toLowerCase()] ?? "default";
}

function withBase<T extends object>(base: T, item: Obj): T & { title?: string; subtitle?: string } {
  const title = trimText(item.title, ADDON_LIMITS.titleLength);
  const subtitle = trimText(item.subtitle, ADDON_LIMITS.descriptionLength);
  if (title) {
    (base as { title?: string }).title = title;
  }
  if (subtitle) {
    (base as { subtitle?: string }).subtitle = subtitle;
  }
  return base;
}

function normalizeStatItems(value: unknown): AddonStatItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: AddonStatItem[] = [];
  for (const entry of value.slice(0, 24)) {
    const item: Obj = isObject(entry) ? entry : { label: entry };
    const label = trimText(item.label ?? item.title ?? item.name, 80);
    if (!label) {
      continue;
    }
    const out: AddonStatItem = {
      label,
      value: cell(item.value ?? item.amount ?? item.text ?? "").slice(0, 120),
    };
    const hint = trimText(item.hint ?? item.subtitle ?? item.detail, 160);
    if (hint) {
      out.hint = hint;
    }
    const tone = normalizeAddonTone(item.tone ?? item.color);
    if (tone !== "default") {
      out.tone = tone;
    }
    items.push(out);
  }
  return items;
}

function normalizeTableColumns(value: unknown): AddonTableColumn[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const columns: AddonTableColumn[] = [];
  for (const entry of value.slice(0, ADDON_LIMITS.columnsPerTable)) {
    if (typeof entry === "string") {
      const label = trimText(entry, 80);
      if (label && !columns.some((column) => column.key === label)) {
        columns.push({ key: label, label, align: "left" });
      }
      continue;
    }
    if (!isObject(entry)) {
      continue;
    }
    const key = trimText(entry.key ?? entry.id ?? entry.label, 60);
    const label = trimText(entry.label ?? entry.title ?? key, 80);
    if (!key || !label || columns.some((column) => column.key === key)) {
      continue;
    }
    const align = entry.align === "right" ? "right" : entry.align === "center" ? "center" : "left";
    columns.push({ key, label, align });
  }
  return columns;
}

function normalizeTableRows(
  value: unknown,
  columns: AddonTableColumn[],
): Array<Record<string, string>> {
  if (!Array.isArray(value)) {
    return [];
  }
  const rows: Array<Record<string, string>> = [];
  for (const entry of value.slice(0, ADDON_LIMITS.rowsPerTable)) {
    const row: Record<string, string> = {};
    if (Array.isArray(entry)) {
      columns.forEach((column, index) => {
        row[column.key] = cell(entry[index]);
      });
      rows.push(row);
      continue;
    }
    if (!isObject(entry)) {
      continue;
    }
    for (const column of columns) {
      const raw = column.key in entry ? entry[column.key] : undefined;
      row[column.key] = cell(raw);
    }
    rows.push(row);
  }
  return rows;
}

function deriveColumnsFromRows(value: unknown): AddonTableColumn[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const columns: AddonTableColumn[] = [];
  for (const entry of value.slice(0, 25)) {
    if (!isObject(entry)) {
      continue;
    }
    for (const key of Object.keys(entry)) {
      if (columns.length >= ADDON_LIMITS.columnsPerTable) {
        return columns;
      }
      const label = trimText(key, 80);
      if (label && !columns.some((column) => column.key === key)) {
        columns.push({ key, label, align: "left" });
      }
    }
  }
  return columns;
}

function normalizeListItems(value: unknown): AddonListItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: AddonListItem[] = [];
  for (const entry of value.slice(0, ADDON_LIMITS.itemsPerBlock)) {
    const item: Obj = isObject(entry) ? entry : { title: entry };
    const title = trimText(item.title ?? item.label ?? item.name, 100);
    if (!title) {
      continue;
    }
    const out: AddonListItem = { title };
    const subtitle = trimText(item.subtitle ?? item.description ?? item.detail, 200);
    if (subtitle) {
      out.subtitle = subtitle;
    }
    if (item.value !== undefined && item.value !== null && item.value !== "") {
      out.value = cell(item.value).slice(0, 120);
    }
    const tone = normalizeAddonTone(item.tone ?? item.color);
    if (tone !== "default") {
      out.tone = tone;
    }
    const href = safeAddonHref(item.href ?? item.url);
    if (href) {
      out.href = href;
    }
    if (typeof item.icon === "string" && item.icon.trim()) {
      out.icon = iconName(item.icon);
    }
    items.push(out);
  }
  return items;
}

function normalizeProgressItems(value: unknown): AddonProgressItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: AddonProgressItem[] = [];
  for (const entry of value.slice(0, 48)) {
    if (!isObject(entry)) {
      continue;
    }
    const label = trimText(entry.label ?? entry.title ?? entry.name, 100);
    if (!label) {
      continue;
    }
    const max = finiteNumber(entry.max, 100, 0.000001, 1e15);
    const rawValue = finiteNumber(entry.value, 0, 0, 1e15);
    const out: AddonProgressItem = { label, value: rawValue, max };
    const unit = trimText(entry.unit, 24);
    if (unit) {
      out.unit = unit;
    }
    const hint = trimText(entry.hint ?? entry.subtitle, 160);
    if (hint) {
      out.hint = hint;
    }
    const tone = normalizeAddonTone(entry.tone ?? entry.color);
    if (tone !== "default") {
      out.tone = tone;
    }
    items.push(out);
  }
  return items;
}

function normalizeBarItems(value: unknown): AddonBarItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: AddonBarItem[] = [];
  for (const entry of value.slice(0, 60)) {
    if (!isObject(entry)) {
      continue;
    }
    const label = trimText(entry.label ?? entry.title ?? entry.name, 80);
    if (!label) {
      continue;
    }
    if (entry.value === undefined || entry.value === null) {
      continue;
    }
    const out: AddonBarItem = {
      label,
      value: finiteNumber(entry.value, 0, 0, 1e15),
    };
    if (entry.value2 !== undefined && entry.value2 !== null) {
      out.value2 = finiteNumber(entry.value2, 0, 0, 1e15);
    }
    const tone = normalizeAddonTone(entry.tone ?? entry.color);
    if (tone !== "default") {
      out.tone = tone;
    }
    const hint = trimText(entry.hint ?? entry.subtitle, 100);
    if (hint) {
      out.hint = hint;
    }
    items.push(out);
  }
  return items;
}

function normalizeBadgeItems(value: unknown): AddonBadgeItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: AddonBadgeItem[] = [];
  for (const entry of value.slice(0, 80)) {
    const item: Obj = isObject(entry) ? entry : { label: entry };
    const label = trimText(item.label ?? item.title ?? item.name, 80);
    if (!label) {
      continue;
    }
    const out: AddonBadgeItem = { label };
    const tone = normalizeAddonTone(item.tone ?? item.color);
    if (tone !== "default") {
      out.tone = tone;
    }
    items.push(out);
  }
  return items;
}

function normalizeLinkItems(value: unknown): AddonLinkItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: AddonLinkItem[] = [];
  for (const entry of value.slice(0, ADDON_LIMITS.linksPerBlock)) {
    if (!isObject(entry)) {
      continue;
    }
    const label = trimText(entry.label ?? entry.title ?? entry.name, 100);
    const href = safeAddonHref(entry.href ?? entry.url);
    if (!label || !href) {
      continue;
    }
    const out: AddonLinkItem = { label, href };
    const description = trimText(entry.description ?? entry.subtitle, 200);
    if (description) {
      out.description = description;
    }
    items.push(out);
  }
  return items;
}

function sanitizeJson(value: unknown, depth = 0, budget = { count: 0 }): unknown {
  if (budget.count > 4000) {
    return null;
  }
  budget.count += 1;
  if (value === null) {
    return null;
  }
  if (typeof value === "string") {
    return value.slice(0, 4000);
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "boolean") {
    return value;
  }
  if (depth >= 8) {
    return "[truncated]";
  }
  if (Array.isArray(value)) {
    return value.slice(0, 200).map((entry) => sanitizeJson(entry, depth + 1, budget));
  }
  if (isObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value).slice(0, 100)) {
      out[key.slice(0, 100)] = sanitizeJson(entry, depth + 1, budget);
    }
    return out;
  }
  return null;
}

function normalizeBlock(value: unknown): AddonBlock | null {
  if (!isObject(value)) {
    return null;
  }
  const type = typeof value.type === "string" ? value.type.trim().toLowerCase() : "";
  switch (type) {
    case "stats": {
      const base = withBase({ type: "stats" as const }, value);
      return { ...base, type: "stats", items: normalizeStatItems(value.items) };
    }
    case "keyvalue":
    case "key-value":
    case "key_value":
    case "details": {
      const base = withBase({ type: "keyvalue" as const }, value);
      return { ...base, type: "keyvalue", items: normalizeStatItems(value.items) };
    }
    case "text":
    case "note": {
      const text = trimText(value.text ?? value.content ?? value.body ?? value.message, ADDON_LIMITS.textLength);
      if (!text) {
        return null;
      }
      const base = withBase({ type: "text" as const, text }, value);
      return { ...base, type: "text", text };
    }
    case "table": {
      const base = withBase({ type: "table" as const }, value);
      const rawRows = Array.isArray(value.rows) ? value.rows : [];
      let columns = normalizeTableColumns(value.columns);
      if (columns.length === 0) {
        columns = deriveColumnsFromRows(rawRows);
      }
      if (columns.length === 0) {
        return null;
      }
      const empty = trimText(value.empty, 120);
      return {
        ...base,
        type: "table",
        columns,
        rows: normalizeTableRows(rawRows, columns),
        ...(empty ? { empty } : {}),
      };
    }
    case "list": {
      const base = withBase({ type: "list" as const }, value);
      return { ...base, type: "list", items: normalizeListItems(value.items) };
    }
    case "progress": {
      const base = withBase({ type: "progress" as const }, value);
      return { ...base, type: "progress", items: normalizeProgressItems(value.items) };
    }
    case "bars":
    case "bar":
    case "chart": {
      const base = withBase({ type: "bars" as const }, value);
      return { ...base, type: "bars", items: normalizeBarItems(value.items ?? value.bars) };
    }
    case "badges":
    case "tags": {
      const base = withBase({ type: "badges" as const }, value);
      return { ...base, type: "badges", items: normalizeBadgeItems(value.items ?? value.badges) };
    }
    case "links":
    case "buttons": {
      const base = withBase({ type: "links" as const }, value);
      return { ...base, type: "links", items: normalizeLinkItems(value.items ?? value.links) };
    }
    case "json":
    case "code": {
      const base = withBase({ type: "json" as const }, value);
      const data = "data" in value ? value.data : value.json ?? value.value;
      return { ...base, type: "json", data: sanitizeJson(data) };
    }
    case "heading":
    case "header": {
      const title = trimText(value.title ?? value.text, ADDON_LIMITS.titleLength);
      if (!title) {
        return null;
      }
      const subtitle = trimText(value.subtitle, ADDON_LIMITS.descriptionLength);
      return subtitle ? { type: "heading", title, subtitle } : { type: "heading", title };
    }
    case "divider":
    case "separator":
      return { type: "divider" };
    default:
      return null;
  }
}

export function normalizeAddonBlocks(value: unknown): AddonBlock[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const blocks: AddonBlock[] = [];
  for (const entry of value.slice(0, ADDON_LIMITS.blocksPerTab)) {
    const block = normalizeBlock(entry);
    if (block) {
      blocks.push(block);
    }
  }
  return blocks;
}

function normalizeSection(value: unknown, manageOnly: boolean): ServerSection {
  if (typeof value === "string") {
    const section = value.trim().toLowerCase();
    if (section === "manage" || section === "manager" || section === "managers" || section === "owner") {
      return "overview";
    }
    if ((SERVER_SECTIONS as readonly string[]).includes(section)) {
      return section as ServerSection;
    }
  }
  void manageOnly;
  return "overview";
}

function normalizeTab(
  value: unknown,
  existing: AddonTabDefinition | undefined,
  now: number,
): AddonTabDefinition | null {
  if (!isObject(value)) {
    return null;
  }
  const id = addonSlug(value.id ?? value.tab ?? value.key);
  if (!id) {
    return null;
  }
  const title = trimText(value.title ?? value.name ?? value.label, ADDON_LIMITS.titleLength) ?? id;
  const description = trimText(value.description ?? value.subtitle, ADDON_LIMITS.descriptionLength) ?? "";
  const order = Math.round(finiteNumber(value.order ?? value.position, 100, -1000, 1000));
  const manageOnly = value.manageOnly === true;
  const section = normalizeSection(value.section, manageOnly);
  const rawRefresh = finiteNumber(value.refreshSeconds ?? value.refresh, 0, 0, 3600);
  const refreshSeconds = rawRefresh <= 0 ? 0 : Math.max(10, Math.round(rawRefresh));
  const badge = trimText(value.badge, 24) ?? null;
  const hasBlocks = Array.isArray(value.blocks) || Array.isArray(value.data);
  let blocks: AddonBlock[];
  if (hasBlocks) {
    blocks = normalizeAddonBlocks(value.blocks ?? value.data);
  } else if (existing) {
    blocks = existing.blocks;
  } else {
    blocks = [];
  }
  const updatedAt = hasBlocks
    ? now
    : existing?.updated_at ?? null;
  return {
    id,
    title,
    icon: iconName(value.icon),
    description,
    order,
    section,
    manageOnly,
    refreshSeconds,
    badge,
    blocks,
    updated_at: updatedAt,
  };
}

/**
 * Normalises a registration payload. Existing tabs keep their last data when
 * the payload omits `blocks`, so plugins can re-register on every startup
 * without wiping the dashboard until fresh data arrives.
 */
export function normalizeAddonDefinition(
  value: unknown,
  existing?: AddonRecord | null,
  now = Date.now(),
): AddonRecord {
  let root: unknown = value;
  if (isObject(root) && root.addon !== undefined && typeof root.addon === "object") {
    root = root.addon;
  }
  if (!isObject(root)) {
    throw new AddonValidationError("Body must be a JSON object describing the addon");
  }
  const addonId = addonSlug(root.id ?? root.addonId ?? root.slug);
  if (!addonId) {
    throw new AddonValidationError(
      "Addon id is required and may contain lowercase letters, digits, '_' and '-' (max 40 characters)",
    );
  }
  const name =
    trimText(root.name ?? root.displayName ?? root.title, ADDON_LIMITS.titleLength) ?? addonId;
  const version = trimText(root.version, 40) ?? "unknown";
  const description = trimText(root.description, ADDON_LIMITS.descriptionLength) ?? "";
  const author = trimText(root.author, 120) ?? "";
  const website = safeAddonHref(root.website ?? root.url) ?? "";
  const icon = iconName(root.icon);

  const existingTabs = new Map<string, AddonTabDefinition>();
  if (existing) {
    for (const tab of existing.tabs) {
      existingTabs.set(tab.id, tab);
    }
  }
  const tabs: AddonTabDefinition[] = [];
  const seen = new Set<string>();
  const rawTabs = Array.isArray(root.tabs) ? root.tabs : [];
  for (const rawTab of rawTabs.slice(0, ADDON_LIMITS.tabsPerAddon)) {
    if (!isObject(rawTab)) {
      continue;
    }
    const tabId = addonSlug(rawTab.id ?? rawTab.tab ?? rawTab.key);
    if (!tabId || seen.has(tabId)) {
      continue;
    }
    const tab = normalizeTab(rawTab, existingTabs.get(tabId), now);
    if (!tab) {
      continue;
    }
    seen.add(tabId);
    tabs.push(tab);
  }
  tabs.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));

  return {
    server_id: existing?.server_id ?? "",
    addon_id: addonId,
    name,
    version,
    description,
    author,
    website,
    icon,
    tabs,
    created_at: existing?.created_at ?? now,
    updated_at: now,
    last_seen_at: now,
  };
}

export function normalizeAddonDataPush(value: unknown): {
  addonId: string;
  tabId: string;
  blocks: AddonBlock[];
} {
  if (!isObject(value)) {
    throw new AddonValidationError("Body must be a JSON object");
  }
  const addonId = addonSlug(value.addon ?? value.addonId ?? value.id);
  if (!addonId) {
    throw new AddonValidationError("addon is required");
  }
  const tabId = addonSlug(value.tab ?? value.tabId ?? value.tab_id);
  if (!tabId) {
    throw new AddonValidationError("tab is required");
  }
  const rawBlocks = value.blocks ?? value.data ?? value.blocksData;
  if (!Array.isArray(rawBlocks)) {
    throw new AddonValidationError("blocks must be an array");
  }
  return { addonId, tabId, blocks: normalizeAddonBlocks(rawBlocks) };
}

/** Coerces a stored MongoDB document into an AddonRecord. */
export function toAddonRecord(doc: Record<string, unknown>): AddonRecord {
  const now = Date.now();
  const tabs: AddonTabDefinition[] = [];
  if (Array.isArray(doc.tabs)) {
    for (const raw of doc.tabs.slice(0, ADDON_LIMITS.tabsPerAddon)) {
      const tab = normalizeStoredTab(raw, now);
      if (tab) {
        tabs.push(tab);
      }
    }
  }
  return {
    server_id: typeof doc.server_id === "string" ? doc.server_id : "",
    addon_id: typeof doc.addon_id === "string" ? doc.addon_id : "",
    name: typeof doc.name === "string" ? doc.name : "",
    version: typeof doc.version === "string" ? doc.version : "unknown",
    description: typeof doc.description === "string" ? doc.description : "",
    author: typeof doc.author === "string" ? doc.author : "",
    website: typeof doc.website === "string" ? doc.website : "",
    icon: typeof doc.icon === "string" ? doc.icon : "puzzle",
    tabs,
    created_at: Number(doc.created_at) || now,
    updated_at: Number(doc.updated_at) || now,
    last_seen_at: Number(doc.last_seen_at) || now,
  };
}

function normalizeStoredTab(raw: unknown, now: number): AddonTabDefinition | null {
  if (!isObject(raw)) {
    return null;
  }
  const id = addonSlug(raw.id);
  if (!id) {
    return null;
  }
  const manageOnly = raw.manageOnly === true;
  const rawRefresh = finiteNumber(raw.refreshSeconds, 0, 0, 3600);
  return {
    id,
    title: trimText(raw.title, ADDON_LIMITS.titleLength) ?? id,
    icon: iconName(raw.icon),
    description: trimText(raw.description, ADDON_LIMITS.descriptionLength) ?? "",
    order: Math.round(finiteNumber(raw.order, 100, -1000, 1000)),
    section: normalizeSection(raw.section, manageOnly),
    manageOnly,
    refreshSeconds: rawRefresh <= 0 ? 0 : Math.max(10, Math.round(rawRefresh)),
    badge: trimText(raw.badge, 24) ?? null,
    blocks: normalizeAddonBlocks(raw.blocks),
    updated_at: Number(raw.updated_at) || null,
  };
}

export function tabToSummary(addon: AddonRecord, tab: AddonTabDefinition): AddonTabSummary {
  return {
    addonId: addon.addon_id,
    addonName: addon.name,
    id: tab.id,
    title: tab.title,
    icon: tab.icon,
    description: tab.description,
    order: tab.order,
    section: tab.section,
    manageOnly: tab.manageOnly,
    badge: tab.badge,
    refreshSeconds: tab.refreshSeconds,
    hasData: tab.blocks.length > 0,
    updatedAt: tab.updated_at,
  };
}
