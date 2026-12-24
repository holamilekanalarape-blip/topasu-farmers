import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["pg"],
  productionBrowserSourceMaps: false,
  experimental: {
    serverActions: {
      // The published host forwards the provider address, while the browser Origin is the public app host.
      allowedOrigins: ["topasufarmer.apps.grok.bot"],
    },
  },
};

export default nextConfig;
