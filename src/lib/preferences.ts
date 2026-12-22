export type Theme = "dark" | "light";
export type ChartType = "area" | "line" | "bar" | "donut" | "radar";

export const DEFAULT_THEME: Theme = "dark";
export const THEME_COOKIE = "servans_theme";

export const DEFAULT_ACCENT_COLOR = "#3291ff";
export const ACCENT_COOKIE = "servans_accent";

export const DEFAULT_CHART_COLOR = "#3291ff";
export const CHART_COLOR_COOKIE = "servans_chart_color";

export const DEFAULT_CHART_TYPE: ChartType = "area";
export const CHART_TYPE_COOKIE = "servans_chart_type";

export const DEFAULT_CHART_GRID = true;
export const CHART_GRID_COOKIE = "servans_chart_grid";

export const DEFAULT_SMOOTH_CURVES = true;
export const SMOOTH_CURVES_COOKIE = "servans_smooth_curves";

export const DEFAULT_COMPACT_LAYOUT = false;
export const COMPACT_LAYOUT_COOKIE = "servans_compact_layout";

export const DEFAULT_REDUCE_MOTION = false;
export const REDUCE_MOTION_COOKIE = "servans_reduce_motion";

/** Colour choices offered as one-click presets in the design settings. */
export const COLOR_PRESETS = [
  "#3291ff",
  "#22d3ee",
  "#34d399",
  "#fbbf24",
  "#fb7185",
  "#c084fc",
  "#ededed",
] as const;

export function normalizeTheme(value: string | null | undefined): Theme {
  return value === "light" ? "light" : DEFAULT_THEME;
}

export function normalizeHexColor(value: string | null | undefined, fallback: string): string {
  const trimmed = (value ?? "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

export function normalizeChartType(value: string | null | undefined): ChartType {
  if (value === "line" || value === "bar" || value === "donut" || value === "radar") {
    return value;
  }
  return DEFAULT_CHART_TYPE;
}

/** Cookies store booleans as "1" / "0"; anything else falls back. */
export function normalizeFlag(value: string | null | undefined, fallback: boolean): boolean {
  if (value === "1" || value === "true") {
    return true;
  }
  if (value === "0" || value === "false") {
    return false;
  }
  return fallback;
}
