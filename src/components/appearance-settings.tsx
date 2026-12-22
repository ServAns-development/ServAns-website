"use client";

import Link from "next/link";
import {
  ChartArea,
  ChartBar,
  ChartLine,
  ChartPie,
  ChartRadar,
  Crown,
  Languages,
  Lock,
  Moon,
  Palette,
  Sparkles,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  COLOR_PRESETS,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_CHART_COLOR,
  type ChartType,
  type Theme,
} from "@/lib/preferences";
import { isHexColor } from "@/lib/theme";
import { useSitePreferences } from "./site-preferences";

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
    </button>
  );
}

function ChartTypeOption({
  value,
  icon: Icon,
  label,
  hint,
  active,
  onSelect,
}: {
  value: ChartType;
  icon: typeof ChartArea;
  label: string;
  hint: string;
  active: boolean;
  onSelect: (type: ChartType) => void;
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
    </button>
  );
}

function ColorControl({
  label,
  hint,
  value,
  fallback,
  resetLabel,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  fallback: string;
  resetLabel: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  function apply(next: string) {
    setDraft(next);
    if (isHexColor(next)) {
      onChange(next.toLowerCase());
    }
  }

  return (
    <div className="rounded-lg border border-line/[0.07] bg-overlay/[0.02] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-ink-100">{label}</span>
        <button
          type="button"
          onClick={() => apply(fallback)}
          className="text-[11px] text-ink-500 transition-colors hover:text-fg"
        >
          {resetLabel}
        </button>
      </div>
      <p className="mt-0.5 text-[11px] leading-4 text-ink-500">{hint}</p>
      <div className="mt-3 flex items-center gap-2">
        <input
          type="color"
          value={isHexColor(draft) ? draft : value}
          onChange={(event) => apply(event.target.value)}
          aria-label={label}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-line/10 bg-ink-900 p-1"
        />
        <input
          className="input h-9 font-mono"
          value={draft}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} hex value`}
          onChange={(event) => apply(event.target.value)}
          onBlur={() => {
            if (!isHexColor(draft)) {
              setDraft(value);
            }
          }}
        />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {COLOR_PRESETS.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => apply(color)}
            aria-label={color}
            title={color}
            className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
              value === color ? "border-fg ring-2 ring-line/25" : "border-line/15"
            }`}
            style={{ background: color }}
          />
        ))}
      </div>
    </div>
  );
}

function ToggleSetting({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-line/[0.07] bg-overlay/[0.02] p-3.5">
      <span className="min-w-0">
        <span className="block text-sm text-ink-100">{label}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-ink-500">{hint}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-line/50 ${
          checked ? "border-accent/40 bg-accent/70" : "border-line/15 bg-overlay/[0.06]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-fg transition-transform ${
            checked ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </span>
    </label>
  );
}

function GroupHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h3 className="text-xs font-medium uppercase tracking-wider text-ink-400">{title}</h3>
      <p className="mt-1 text-[11px] leading-5 text-ink-500">{hint}</p>
    </div>
  );
}

export function AppearanceSettings({
  className = "",
  premium = false,
}: {
  className?: string;
  /** Custom accent and chart colors are a Premium feature. */
  premium?: boolean;
}) {
  const {
    theme,
    setTheme,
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
    t,
    languages,
  } = useSitePreferences();

  return (
    <section className={`card p-5 ${className}`}>
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
          <Palette className="h-4 w-4 text-ink-300" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-fg">{t("preferences.title")}</h2>
          <p className="mt-1 text-xs leading-5 text-ink-500">{t("preferences.description")}</p>
        </div>
      </div>

      <div className="mt-5 space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-ink-400">
                {t("preferences.appearance")}
              </h3>
              <span className="badge">
                {theme === "dark" ? t("preferences.dark") : t("preferences.light")}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-5 text-ink-500">
              {t("preferences.appearanceHint")}
            </p>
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
            <h3 className="text-xs font-medium uppercase tracking-wider text-ink-400">
              {t("preferences.language")}
            </h3>
            <p className="mt-1 text-[11px] leading-5 text-ink-500">
              {t("preferences.languageHint")}
            </p>
            <label className="label mt-3" htmlFor="interface-language">
              <Languages className="mr-1.5 inline h-3 w-3" />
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
          </div>
        </div>

        <div className="border-t border-line/[0.06] pt-5">
          <GroupHeading title={t("preferences.colors")} hint={t("preferences.colorsHint")} />
          {premium ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <ColorControl
                label={t("preferences.accentColor")}
                hint={t("preferences.accentColorHint")}
                value={accentColor}
                fallback={DEFAULT_ACCENT_COLOR}
                resetLabel={t("preferences.reset")}
                onChange={setAccentColor}
              />
              <ColorControl
                label={t("preferences.chartColor")}
                hint={t("preferences.chartColorHint")}
                value={chartColor}
                fallback={DEFAULT_CHART_COLOR}
                resetLabel={t("preferences.reset")}
                onChange={setChartColor}
              />
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] p-3.5">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-amber-400/25 bg-amber-400/10">
                <Lock className="h-4 w-4 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-sm font-medium text-ink-100">
                  <Crown className="h-3.5 w-3.5 text-amber-300" />
                  {t("preferences.colorsLocked")}
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-ink-500">
                  {t("preferences.colorsLockedHint")}
                </p>
              </div>
              <Link href="/upgrade" className="btn-secondary h-8 text-xs">
                {t("nav.plan.upgrade")}
              </Link>
            </div>
          )}
        </div>

        <div className="border-t border-line/[0.06] pt-5">
          <GroupHeading
            title={t("preferences.dataDisplay")}
            hint={t("preferences.dataDisplayHint")}
          />
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <ChartTypeOption
              value="area"
              icon={ChartArea}
              label={t("preferences.chartArea")}
              hint={t("preferences.chartAreaHint")}
              active={chartType === "area"}
              onSelect={setChartType}
            />
            <ChartTypeOption
              value="line"
              icon={ChartLine}
              label={t("preferences.chartLine")}
              hint={t("preferences.chartLineHint")}
              active={chartType === "line"}
              onSelect={setChartType}
            />
            <ChartTypeOption
              value="bar"
              icon={ChartBar}
              label={t("preferences.chartBar")}
              hint={t("preferences.chartBarHint")}
              active={chartType === "bar"}
              onSelect={setChartType}
            />
            <ChartTypeOption
              value="donut"
              icon={ChartPie}
              label={t("preferences.chartDonut")}
              hint={t("preferences.chartDonutHint")}
              active={chartType === "donut"}
              onSelect={setChartType}
            />
            <ChartTypeOption
              value="radar"
              icon={ChartRadar}
              label={t("preferences.chartRadar")}
              hint={t("preferences.chartRadarHint")}
              active={chartType === "radar"}
              onSelect={setChartType}
            />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <ToggleSetting
              label={t("preferences.chartGrid")}
              hint={t("preferences.chartGridHint")}
              checked={chartGrid}
              onChange={setChartGrid}
            />
            <ToggleSetting
              label={t("preferences.smoothCurves")}
              hint={t("preferences.smoothCurvesHint")}
              checked={smoothCurves}
              onChange={setSmoothCurves}
            />
            <ToggleSetting
              label={t("preferences.compactLayout")}
              hint={t("preferences.compactLayoutHint")}
              checked={compactLayout}
              onChange={setCompactLayout}
            />
            <ToggleSetting
              label={t("preferences.reduceMotion")}
              hint={t("preferences.reduceMotionHint")}
              checked={reduceMotion}
              onChange={setReduceMotion}
            />
          </div>
        </div>

        <p className="flex items-center gap-1.5 border-t border-line/[0.06] pt-4 text-[11px] text-ink-500">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          {t("preferences.instantHint")}
        </p>
      </div>
    </section>
  );
}
