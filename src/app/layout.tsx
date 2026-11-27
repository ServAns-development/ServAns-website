import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ServAns — Minecraft analytics, hosted for you",
    template: "%s · ServAns",
  },
  description:
    "Connect your Minecraft server with a key and watch TPS, players, memory and plugin health from a fast, hosted dashboard.",
  applicationName: "ServAns",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
