/** npm run test:db : runs the test suite against the real PostgreSQL named in .env.test.local.
 *  It needs an empty database kept only for testing: it loads demo data and the tests change it. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync(".env.test.local")) process.loadEnvFile(".env.test.local");
const url = process.env.TEST_DATABASE_URL;
function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
if (!url) stop("Put the connection string of an empty test database in .env.test.local as TEST_DATABASE_URL=...");
if (!/^postgres(ql)?:\/\//.test(url)) stop("TEST_DATABASE_URL must start with postgres:// or postgresql://");
process.env.DATABASE_URL = url;

const { getDriver, migrate } = await import("../src/db/client");
const { seed } = await import("../src/db/seed");
const db = await getDriver();
const [{ count }] = await db.query<{ count: number }>(
  "select count(*)::int as count from information_schema.tables where table_schema='public'");
// Refusing a used database is what protects a live one from being filled with demo data.
if (count) {
  await db.close();
  stop("That database is not empty. Create a new, empty one for testing (never use the live database).");
}
console.log("Applied:", (await migrate(db)).join(", "));
process.env.SEED_ADMIN_PASSWORD = "local-demo-pass"; // the password the tests sign in with
await db.transaction(seed);
console.log("Demo data loaded. Running tests…");
await db.close();
const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run"], { stdio: "inherit", env: process.env });
process.exit(run.status ?? 1);
