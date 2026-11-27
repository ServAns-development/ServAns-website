import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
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
    default: "ServAns — Minecraft analytics, hosted for you",
    template: "%s · ServAns",
  },
  description:
    "Connect your Minecraft server with a key and watch TPS, players, memory and plugin health from a fast, hosted dashboard.",
  applicationName: "ServAns",
  openGraph: {
    type: "website",
    siteName: "ServAns",
    title: "ServAns — Minecraft analytics, hosted for you",
    description:
      "Connect your Minecraft server with a key and watch TPS, players, memory and plugin health from a fast, hosted dashboard.",
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "ServAns — Minecraft analytics, hosted for you",
    description:
      "Connect your Minecraft server with a key and watch TPS, players, memory and plugin health from a fast, hosted dashboard.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
