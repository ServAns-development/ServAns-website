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
  DEFAULT_THEME,
  THEME_COOKIE,
  normalizeTheme,
  type Theme,
} from "@/lib/preferences";

type SitePreferencesValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
  languages: LanguageOption[];
};

const SitePreferencesContext = createContext<SitePreferencesValue | null>(null);

function writeCookie(name: string, value: string) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax${secure}`;
}

export function SitePreferencesProvider({
  initialTheme,
  initialLocale,
  children,
}: {
  initialTheme: Theme;
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [theme, setThemeState] = useState<Theme>(normalizeTheme(initialTheme));
  const [locale, setLocaleState] = useState<Locale>(normalizeLocale(initialLocale));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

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
      locale,
      setLocale,
      t: (key, values) => translate(dictionary, key, values),
      languages: languageOptions(),
    };
  }, [locale, setLocale, setTheme, theme, toggleTheme]);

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
      locale: DEFAULT_LOCALE,
      setLocale: () => undefined,
      t: (key, values) => translate(getDictionary(DEFAULT_LOCALE), key, values),
      languages: languageOptions(),
    };
  }
  return value;
}
