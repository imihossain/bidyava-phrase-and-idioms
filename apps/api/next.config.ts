import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  // monorepo root (silences the multiple-lockfiles warning)
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  // workspace packages ship TypeScript sources
  transpilePackages: ["@phrase/core", "@phrase/shared", "@phrase/db"],
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  poweredByHeader: false,
  // the API test suite runs its own server (port 4100) with a separate build dir so it never clobbers `.next`
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // test server only: keep every compiled route in memory so the suite doesn't pay cold compiles mid-run
  ...(process.env.NEXT_DIST_DIR
    ? { onDemandEntries: { maxInactiveAge: 60 * 60 * 1000, pagesBufferLength: 500 } }
    : {}),
};

export default config;
