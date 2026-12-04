import path from "node:path";
import type { NextConfig } from "next";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:4000";

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // monorepo root (silences the multiple-lockfile warning; traces workspace deps correctly)
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@phrase/shared"],
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_ORIGIN}/api/:path*` }];
  },
};

export default config;
