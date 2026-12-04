"use client";

import { Check, Languages, Moon, Sun } from "lucide-react";
import { useSitePreferences } from "./site-preferences";
import type { Theme } from "@/lib/preferences";

function ThemeOption({
  value,
  icon: Icon,
  label,
  hint,
  active,
  onSelect,
}: {
  value: Theme;
  icon: typeof Moon;
  label: string;
  hint: string;
  active: boolean;
  onSelect: (theme: Theme) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      aria-pressed={active}
      className={`relative rounded-lg border p-3 text-left transition-colors ${
        active
          ? "border-fg/30 bg-overlay/[0.06]"
          : "border-line/10 bg-overlay/[0.02] hover:border-line/20 hover:bg-overlay/[0.04]"
      }`}
    >
      <span className="flex items-center gap-2 text-xs font-medium text-fg">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
      <span className="mt-1 block text-[11px] leading-5 text-ink-500">{hint}</span>
      {active && <Check className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-emerald-400" />}
    </button>
  );
}

export function AppearanceSettings({ className = "" }: { className?: string }) {
  const { theme, setTheme, locale, setLocale, t, languages } = useSitePreferences();

  return (
    <section className={`card p-5 ${className}`}>
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
          <Languages className="h-4 w-4 text-ink-300" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-fg">{t("preferences.title")}</h2>
          <p className="mt-1 text-xs leading-5 text-ink-500">{t("preferences.description")}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-medium uppercase tracking-wider text-ink-400">
              {t("preferences.appearance")}
            </h3>
            <span className="badge">{theme === "dark" ? t("preferences.dark") : t("preferences.light")}</span>
          </div>
          <p className="mt-1 text-[11px] leading-5 text-ink-500">{t("preferences.appearanceHint")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <ThemeOption
              value="dark"
              icon={Moon}
              label={t("preferences.dark")}
              hint={t("preferences.darkHint")}
              active={theme === "dark"}
              onSelect={setTheme}
            />
            <ThemeOption
              value="light"
              icon={Sun}
              label={t("preferences.light")}
              hint={t("preferences.lightHint")}
              active={theme === "light"}
              onSelect={setTheme}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-medium uppercase tracking-wider text-ink-400">
              {t("preferences.language")}
            </h3>
            <span className="badge">{languages.length} JSON</span>
          </div>
          <p className="mt-1 text-[11px] leading-5 text-ink-500">{t("preferences.languageHint")}</p>
          <label className="label mt-3" htmlFor="interface-language">
            {t("preferences.interfaceLanguage")}
          </label>
          <select
            id="interface-language"
            className="input"
            value={locale}
            onChange={(event) => setLocale(event.target.value as typeof locale)}
          >
            {languages.map((language) => (
              <option key={language.code} value={language.code}>
                {language.nativeName} ({language.code})
              </option>
            ))}
          </select>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            {t("preferences.saved")}
          </p>
        </div>
      </div>

      <p className="mt-4 border-t border-line/[0.06] pt-3 text-[11px] leading-5 text-ink-500">
        {t("preferences.translationNote")}
      </p>
    </section>
  );
}
