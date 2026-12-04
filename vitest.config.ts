import { defineConfig } from "vitest/config";

/**
 * Two projects:
 *  - unit: pure tests next to the code (packages/*, apps/api) — no DB, no network
 *  - api:  integration tests in tests/api — boots the real API on :4100 against phrase_idioms_test
 * Run one with `--project unit` / `--project api` (see tests/README.md).
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["packages/*/src/**/*.test.ts", "apps/api/lib/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        test: {
          name: "api",
          include: ["tests/api/**/*.test.ts"],
          environment: "node",
          globalSetup: ["tests/api/global-setup.ts"],
          // one shared API server + test DB: run the files one after another in a single fork
          pool: "forks",
          poolOptions: { forks: { singleFork: true } },
          testTimeout: 300_000,
          hookTimeout: 300_000,
        },
      },
    ],
  },
});
