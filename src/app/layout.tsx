import type { Metadata } from "next";
import { cookies } from "next/headers";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { SitePreferencesProvider } from "@/components/site-preferences";
import { DEFAULT_LOCALE, LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";
import { DEFAULT_THEME, THEME_COOKIE, normalizeTheme } from "@/lib/preferences";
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

  return (
    <html
      lang={locale}
      data-theme={theme}
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="font-sans">
        <SitePreferencesProvider initialTheme={theme} initialLocale={locale}>
          {children}
        </SitePreferencesProvider>
      </body>
    </html>
  );
}
