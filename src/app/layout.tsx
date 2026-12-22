import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { cookies } from "next/headers";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { SitePreferencesProvider } from "@/components/site-preferences";
import { DEFAULT_LOCALE, LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";
import { getCurrentUser, isAdmin, isPremium } from "@/lib/session";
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
} from "@/lib/preferences";
import { hexToRgbChannels } from "@/lib/theme";
import "./globals.css";

function resolveAppUrl(): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fall through to platform defaults if APP_URL is malformed.
    }
  }
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) {
    return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

const appUrl = resolveAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "ServAns — Minecraft analytics for your server",
    template: "%s · ServAns",
  },
  description:
    "Connect your Minecraft server with a key and watch TPS, players, memory and plugin health from one fast dashboard.",
  applicationName: "ServAns",
  openGraph: {
    type: "website",
    siteName: "ServAns",
    title: "ServAns — Minecraft analytics for your server",
    description:
      "Connect your Minecraft server with a key and watch TPS, players, memory and plugin health from one fast dashboard.",
    url: appUrl,
    images: [
      {
        url: "/assets/png/banner_background.png",
        width: 1200,
        height: 630,
        alt: "ServAns — Minecraft analytics for your server",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ServAns — Minecraft analytics for your server",
    description:
      "Connect your Minecraft server with a key and watch TPS, players, memory and plugin health from one fast dashboard.",
    images: [
      "/assets/png/banner_background.png"
    ],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const locale = normalizeLocale(store.get(LOCALE_COOKIE)?.value ?? DEFAULT_LOCALE);
  const theme = normalizeTheme(store.get(THEME_COOKIE)?.value ?? DEFAULT_THEME);
  // Custom colors are a Premium feature: ignore stored colors for free accounts.
  const currentUser = await getCurrentUser();
  const premiumAccess = Boolean(
    currentUser && (isAdmin(currentUser) || isPremium(currentUser)),
  );
  const accentColor = premiumAccess
    ? normalizeHexColor(store.get(ACCENT_COOKIE)?.value, DEFAULT_ACCENT_COLOR)
    : DEFAULT_ACCENT_COLOR;
  const chartColor = premiumAccess
    ? normalizeHexColor(store.get(CHART_COLOR_COOKIE)?.value, DEFAULT_CHART_COLOR)
    : DEFAULT_CHART_COLOR;
  const chartType = normalizeChartType(store.get(CHART_TYPE_COOKIE)?.value ?? DEFAULT_CHART_TYPE);
  const chartGrid = normalizeFlag(store.get(CHART_GRID_COOKIE)?.value, DEFAULT_CHART_GRID);
  const smoothCurves = normalizeFlag(
    store.get(SMOOTH_CURVES_COOKIE)?.value,
    DEFAULT_SMOOTH_CURVES,
  );
  const compactLayout = normalizeFlag(
    store.get(COMPACT_LAYOUT_COOKIE)?.value,
    DEFAULT_COMPACT_LAYOUT,
  );
  const reduceMotion = normalizeFlag(
    store.get(REDUCE_MOTION_COOKIE)?.value,
    DEFAULT_REDUCE_MOTION,
  );
  const accentChannels = hexToRgbChannels(accentColor) ?? "50 145 255";
  const rootStyle = {
    "--accent": accentChannels,
    "--chart-players": chartColor,
  } as CSSProperties;

  return (
    <html
      lang={locale}
      data-theme={theme}
      data-density={compactLayout ? "compact" : "comfortable"}
      data-reduce-motion={reduceMotion ? "true" : "false"}
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      style={rootStyle}
    >
      <body className="font-sans">
        <SitePreferencesProvider
          premium={premiumAccess}
          initialTheme={theme}
          initialLocale={locale}
          initialAccentColor={accentColor}
          initialChartColor={chartColor}
          initialChartType={chartType}
          initialChartGrid={chartGrid}
          initialSmoothCurves={smoothCurves}
          initialCompactLayout={compactLayout}
          initialReduceMotion={reduceMotion}
        >
          {children}
        </SitePreferencesProvider>
      </body>
    </html>
  );
}
