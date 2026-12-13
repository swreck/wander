import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    testTimeout: 30000,
    hookTimeout: 30000,
    // (test files run side by side on one database: vitest 4 ignores the old `singleFork`, so it is gone. A sweep over
    // every trip, like remindNow, takes the file's own trip in tests. Dec 13 2026)
    pool: "forks",
    globalSetup: "./tests/vitest-global-setup.ts",
    setupFiles: ["./tests/vitest-setup.ts"],
  },
});
