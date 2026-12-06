import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongodb"],
  poweredByHeader: false,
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
    ];
  },
};

export default nextConfig;
