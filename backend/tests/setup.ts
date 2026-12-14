import { execSync } from "node:child_process";
import type { TestProject } from "vitest/node";

// Creates the test database and applies migrations before the tests run.
export default function setup(project: TestProject) {
  if (process.env.SKIP_MIGRATE) return;
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: project.config.env.DATABASE_URL },
  });
}
