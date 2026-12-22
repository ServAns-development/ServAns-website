"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  getDictionary,
  languageOptions,
  normalizeLocale,
  translate,
  type LanguageOption,
  type Locale,
} from "@/lib/i18n";
import {
  ACCENT_COOKIE,
  CHART_COLOR_COOKIE,
  CHART_GRID_COOKIE,
  CHART_TYPE_COOKIE,
  COMPACT_LAYOUT_COOKIE,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_CHART_COLOR,
  DEFAULT_CHART_GRID,
  DEFAULT_CHART_TYPE,
  DEFAULT_COMPACT_LAYOUT,
  DEFAULT_REDUCE_MOTION,
  DEFAULT_SMOOTH_CURVES,
  DEFAULT_THEME,
  REDUCE_MOTION_COOKIE,
  SMOOTH_CURVES_COOKIE,
  THEME_COOKIE,
  normalizeChartType,
  normalizeFlag,
  normalizeHexColor,
  normalizeTheme,
  type ChartType,
  type Theme,
} from "@/lib/preferences";
import { hexToRgbChannels } from "@/lib/theme";

type SitePreferencesValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  accentColor: string;
  setAccentColor: (color: string) => void;
  chartColor: string;
  setChartColor: (color: string) => void;
  chartType: ChartType;
  setChartType: (type: ChartType) => void;
  chartGrid: boolean;
  setChartGrid: (enabled: boolean) => void;
  smoothCurves: boolean;
  setSmoothCurves: (enabled: boolean) => void;
  compactLayout: boolean;
  setCompactLayout: (enabled: boolean) => void;
  reduceMotion: boolean;
  setReduceMotion: (enabled: boolean) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
  languages: LanguageOption[];
};

export type SitePreferencesInitial = {
  theme: Theme;
  locale: Locale;
  accentColor: string;
  chartColor: string;
  chartType: ChartType;
  chartGrid: boolean;
  smoothCurves: boolean;
  compactLayout: boolean;
  reduceMotion: boolean;
};

const SitePreferencesContext = createContext<SitePreferencesValue | null>(null);

function writeCookie(name: string, value: string) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax${secure}`;
}

export function SitePreferencesProvider({
  premium = false,
  initialTheme,
  initialLocale,
  initialAccentColor = DEFAULT_ACCENT_COLOR,
  initialChartColor = DEFAULT_CHART_COLOR,
  initialChartType = DEFAULT_CHART_TYPE,
  initialChartGrid = DEFAULT_CHART_GRID,
  initialSmoothCurves = DEFAULT_SMOOTH_CURVES,
  initialCompactLayout = DEFAULT_COMPACT_LAYOUT,
  initialReduceMotion = DEFAULT_REDUCE_MOTION,
  children,
}: {
  /** Custom accent and chart colors require Premium (or staff) access. */
  premium?: boolean;
  initialTheme: Theme;
  initialLocale: Locale;
  initialAccentColor?: string;
  initialChartColor?: string;
  initialChartType?: ChartType;
  initialChartGrid?: boolean;
  initialSmoothCurves?: boolean;
  initialCompactLayout?: boolean;
  initialReduceMotion?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [theme, setThemeState] = useState<Theme>(normalizeTheme(initialTheme));
  const [locale, setLocaleState] = useState<Locale>(normalizeLocale(initialLocale));
  const [accentColor, setAccentColorState] = useState(
    normalizeHexColor(initialAccentColor, DEFAULT_ACCENT_COLOR),
  );
  const [chartColor, setChartColorState] = useState(
    normalizeHexColor(initialChartColor, DEFAULT_CHART_COLOR),
  );
  const [chartType, setChartTypeState] = useState<ChartType>(normalizeChartType(initialChartType));
  const [chartGrid, setChartGridState] = useState(normalizeFlag(String(initialChartGrid), DEFAULT_CHART_GRID));
  const [smoothCurves, setSmoothCurvesState] = useState(
    normalizeFlag(String(initialSmoothCurves), DEFAULT_SMOOTH_CURVES),
  );
  const [compactLayout, setCompactLayoutState] = useState(
    normalizeFlag(String(initialCompactLayout), DEFAULT_COMPACT_LAYOUT),
  );
  const [reduceMotion, setReduceMotionState] = useState(
    normalizeFlag(String(initialReduceMotion), DEFAULT_REDUCE_MOTION),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const root = document.documentElement;
    const channels = hexToRgbChannels(accentColor);
    if (channels) {
      root.style.setProperty("--accent", channels);
    }
    root.style.setProperty("--chart-players", chartColor);
    root.dataset.density = compactLayout ? "compact" : "comfortable";
    root.dataset.reduceMotion = reduceMotion ? "true" : "false";
  }, [accentColor, chartColor, compactLayout, reduceMotion]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    writeCookie(THEME_COOKIE, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = current === "dark" ? "light" : "dark";
      writeCookie(THEME_COOKIE, next);
      return next;
    });
  }, []);

  const setAccentColor = useCallback(
    (next: string) => {
      if (!premium) {
        return;
      }
      const value = normalizeHexColor(next, DEFAULT_ACCENT_COLOR);
      setAccentColorState(value);
      writeCookie(ACCENT_COOKIE, value);
    },
    [premium],
  );

  const setChartColor = useCallback(
    (next: string) => {
      if (!premium) {
        return;
      }
      const value = normalizeHexColor(next, DEFAULT_CHART_COLOR);
      setChartColorState(value);
      writeCookie(CHART_COLOR_COOKIE, value);
    },
    [premium],
  );

  const setChartType = useCallback((next: ChartType) => {
    const value = normalizeChartType(next);
    setChartTypeState(value);
    writeCookie(CHART_TYPE_COOKIE, value);
  }, []);

  const setChartGrid = useCallback((next: boolean) => {
    setChartGridState(next);
    writeCookie(CHART_GRID_COOKIE, next ? "1" : "0");
  }, []);

  const setSmoothCurves = useCallback((next: boolean) => {
    setSmoothCurvesState(next);
    writeCookie(SMOOTH_CURVES_COOKIE, next ? "1" : "0");
  }, []);

  const setCompactLayout = useCallback((next: boolean) => {
    setCompactLayoutState(next);
    writeCookie(COMPACT_LAYOUT_COOKIE, next ? "1" : "0");
  }, []);

  const setReduceMotion = useCallback((next: boolean) => {
    setReduceMotionState(next);
    writeCookie(REDUCE_MOTION_COOKIE, next ? "1" : "0");
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) {
        return;
      }
      setLocaleState(next);
      writeCookie(LOCALE_COOKIE, next);
      // Re-render server components so their text uses the new dictionary too.
      router.refresh();
    },
    [locale, router],
  );

  const value = useMemo<SitePreferencesValue>(() => {
    const dictionary = getDictionary(locale);
    return {
      theme,
      setTheme,
      toggleTheme,
      accentColor,
      setAccentColor,
      chartColor,
      setChartColor,
      chartType,
      setChartType,
      chartGrid,
      setChartGrid,
      smoothCurves,
      setSmoothCurves,
      compactLayout,
      setCompactLayout,
      reduceMotion,
      setReduceMotion,
      locale,
      setLocale,
      t: (key, values) => translate(dictionary, key, values),
      languages: languageOptions(),
    };
  }, [
    accentColor,
    chartColor,
    chartGrid,
    chartType,
    compactLayout,
    locale,
    premium,
    reduceMotion,
    setAccentColor,
    setChartColor,
    setChartGrid,
    setChartType,
    setCompactLayout,
    setLocale,
    setReduceMotion,
    setSmoothCurves,
    setTheme,
    smoothCurves,
    theme,
    toggleTheme,
  ]);

  return <SitePreferencesContext.Provider value={value}>{children}</SitePreferencesContext.Provider>;
}

export function useSitePreferences(): SitePreferencesValue {
  const value = useContext(SitePreferencesContext);
  if (!value) {
    // Keep isolated previews and tests usable without the root provider.
    return {
      theme: DEFAULT_THEME,
      setTheme: () => undefined,
      toggleTheme: () => undefined,
      accentColor: DEFAULT_ACCENT_COLOR,
      setAccentColor: () => undefined,
      chartColor: DEFAULT_CHART_COLOR,
      setChartColor: () => undefined,
      chartType: DEFAULT_CHART_TYPE,
      setChartType: () => undefined,
      chartGrid: DEFAULT_CHART_GRID,
      setChartGrid: () => undefined,
      smoothCurves: DEFAULT_SMOOTH_CURVES,
      setSmoothCurves: () => undefined,
      compactLayout: DEFAULT_COMPACT_LAYOUT,
      setCompactLayout: () => undefined,
      reduceMotion: DEFAULT_REDUCE_MOTION,
      setReduceMotion: () => undefined,
      locale: DEFAULT_LOCALE,
      setLocale: () => undefined,
      t: (key, values) => translate(getDictionary(DEFAULT_LOCALE), key, values),
      languages: languageOptions(),
    };
  }
  return value;
}
