import { defineConfig } from "vitest/config";

// Tests use their own database and Redis db number, and wipe both.
export default defineConfig({
  test: {
    globalSetup: "./tests/setup.ts",
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5433/restaurant_test",
      REDIS_URL: process.env.TEST_REDIS_URL ?? "redis://127.0.0.1:6379/15",
      JWT_SECRET: "test-secret-test-secret-test-secret-123",
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: "2525",
    },
  },
});
