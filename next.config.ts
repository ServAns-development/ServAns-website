import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongodb"],
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
    ],
  },
  turbopack: {
    root: process.cwd(),
  },
  async redirects() {
    return [
      {
        source: "/discord",
        destination: "https://discord.gg/zSnxhBAwR7",
        permanent: false,
      },
      {
        // The admin panel used to have its own settings page that only showed
        // the shared appearance and language preferences. They now live in the
        // account settings page for everyone.
        source: "/admin/settings",
        destination: "/dashboard/settings",
        permanent: false,
      },
      {
        // The feature roadmap and the repository universe are now one page.
        source: "/roadmap/features",
        destination: "/roadmap",
        permanent: false,
      },
      {
        // Addon reference pages were merged into sub-tabs of the Addon docs.
        source: "/docs/addons",
        destination: "/docs/addon/overview",
        permanent: true,
      },
      {
        source: "/docs/plugin-api",
        destination: "/docs/addon/api",
        permanent: true,
      },
      {
        source: "/docs/http-api",
        destination: "/docs/addon/api",
        permanent: true,
      },
      {
        source: "/docs/blocks",
        destination: "/docs/addon/blocks",
        permanent: true,
      },
      {
        source: "/docs/addon/java",
        destination: "/docs/addon/api",
        permanent: true,
      },
      {
        source: "/docs/addon/http",
        destination: "/docs/addon/api",
        permanent: true,
      },
      {
        source: "/docs/addon/example",
        destination: "/docs/addon/overview",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
