export const SETTINGS_TAB_IDS = [
  "design",
  "profile",
  "security",
  "connections",
  "account",
] as const;

export type SettingsTabId = (typeof SETTINGS_TAB_IDS)[number];

export function isSettingsTab(value: string | null | undefined): value is SettingsTabId {
  return Boolean(value && (SETTINGS_TAB_IDS as readonly string[]).includes(value));
}

export function normalizeSettingsTab(value: string | null | undefined): SettingsTabId {
  return isSettingsTab(value) ? value : "design";
}

export function settingsTabHref(tab: SettingsTabId): string {
  return tab === "design" ? "/dashboard/settings" : `/dashboard/settings/${tab}`;
}
