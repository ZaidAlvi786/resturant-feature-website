import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/** Minimal query surface shared by the embedded (PGlite) and server (pg) drivers. */
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Inside withTenant only: run once the transaction has committed. */
  afterCommit?(task: () => Promise<void>): void;
}
interface Driver extends Db {
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (db: Db) => Promise<T>): Promise<T>;
  listen(channel: string, onMessage: (payload: string) => void): Promise<void>;
  close(): Promise<void>;
  embedded: boolean;
}

async function createPglite(url: string): Promise<Driver> {
  const { PGlite } = await import("@electric-sql/pglite");
  let dir: string | undefined;
  if (url !== "memory://") {
    dir = path.join(process.cwd(), ".data", "pglite");
    mkdirSync(dir, { recursive: true });
  }
  const pg = await PGlite.create(dir);
  return {
    embedded: true,
    query: async <T,>(sql: string, params: unknown[] = []) => (await pg.query<T>(sql, params)).rows,
    exec: async (sql) => void (await pg.exec(sql)),
    transaction: <T,>(fn: (db: Db) => Promise<T>) =>
      pg.transaction((tx) =>
        fn({ query: async <R,>(s: string, p: unknown[] = []) => (await tx.query<R>(s, p)).rows }),
      ) as Promise<T>,
    listen: async (channel, onMessage) => void (await pg.listen(channel, onMessage)),
    close: () => pg.close(),
  };
}

async function createPool(url: string): Promise<Driver> {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: url, max: Number(process.env.DATABASE_POOL_MAX) || (process.env.VERCEL ? 3 : 10) });
  // An idle connection dropped by the server must not take the process down; the pool replaces it.
  pool.on("error", (error) => console.error(`[db] idle connection lost: ${error.message}`));
  const wrap = (c: { query: (s: string, p?: unknown[]) => Promise<{ rows: unknown[] }> }): Db => ({
    query: async <T,>(sql: string, params: unknown[] = []) => (await c.query(sql, params)).rows as T[],
  });
  return {
    embedded: false,
    ...wrap(pool),
    exec: async (sql) => void (await pool.query(sql)),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await fn(wrap(client));
        await client.query("commit");
        return result;
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    },
    async listen(channel, onMessage) {
      // LISTEN needs its own long-lived connection, reopened if the database restarts or drops it.
      const open = async () => {
        const client = new pg.Client({ connectionString: url, keepAlive: true });
        let lost = false;
        const retry = () => {
          if (lost) return;
          lost = true;
          void client.end().catch(() => {});
          const again = () => setTimeout(() => open().catch(again), 3000);
          again();
        };
        client.on("error", (error) => { console.error(`[db] live updates connection lost: ${error.message}`); retry(); });
        client.on("end", retry);
        client.on("notification", (n) => n.payload && onMessage(n.payload));
        try {
          await client.connect();
          await client.query(`listen ${channel}`);
        } catch (error) {
          lost = true;
          void client.end().catch(() => {});
          throw error;
        }
      };
      await open();
    },
    close: () => pool.end(),
  };
}

export async function migrate(driver: Pick<Driver, "exec" | "query">): Promise<string[]> {
  await driver.exec("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  await driver.exec("alter table schema_migrations enable row level security");
  const done = new Set((await driver.query<{ name: string }>("select name from schema_migrations")).map((r) => r.name));
  const dir = path.join(process.cwd(), "src", "db", "migrations");
  const applied: string[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(file)) continue;
    // One multi-statement string runs as a single implicit transaction.
    await driver.exec(`${readFileSync(path.join(dir, file), "utf8")}\n;insert into schema_migrations (name) values ('${file}');`);
    applied.push(file);
  }
  return applied;
}

const globalDb = globalThis as unknown as { __db?: Promise<Driver> };

async function boot(): Promise<Driver> {
  // Without this, a forgotten variable would start a live site on a throwaway database with demo accounts.
  if (!process.env.DATABASE_URL && process.env.NODE_ENV === "production" && process.env.ALLOW_EMBEDDED_DB !== "1")
    throw new Error("DATABASE_URL must be set in production");
  const url = process.env.DATABASE_URL || "file://";
  const embedded = url === "file://" || url === "memory://";
  const driver = embedded ? await createPglite(url) : await createPool(url);
  // The embedded database is for development: keep it migrated and seeded automatically.
  if (embedded) {
    await migrate(driver);
    const [{ count }] = await driver.query<{ count: number }>("select count(*)::int as count from tenants");
    if (count === 0) {
      const { seed } = await import("./seed");
      await seed(driver);
    }
  }
  return driver;
}

export function getDriver(): Promise<Driver> {
  globalDb.__db ??= boot().catch((error) => {
    globalDb.__db = undefined;
    throw error;
  });
  return globalDb.__db;
}

/** Platform-level queries (tenant lookup, authentication). Bypasses tenant policies: use sparingly. */
export async function platformQuery<T = Record<string, unknown>>(sql: string, params?: unknown[]) {
  return (await getDriver()).query<T>(sql, params);
}

/** Atomic platform-level work (accounts, memberships). Bypasses tenant policies: use sparingly. */
export async function platformTransaction<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  return (await getDriver()).transaction(fn);
}

/** Every tenant-scoped read and write goes through here, so row level security applies. */
export async function withTenant<T>(tenantId: string, fn: (db: Db) => Promise<T>): Promise<T> {
  const driver = await getDriver();
  const tasks: (() => Promise<void>)[] = [];
  const result = await driver.transaction(async (db) => {
    await db.query("set local role app_user");
    await db.query("select set_config('app.tenant_id', $1, true)", [tenantId]);
    return fn({ ...db, afterCommit: (task) => void tasks.push(task) });
  });
  // Awaited: a serverless function may be frozen as soon as it has responded.
  for (const task of tasks) await task();
  return result;
}
