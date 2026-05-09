import { platformQuery, withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { audit } from "./settings";

export interface TableRow { id: string; number: number; seats: number; token: string; active: boolean; openOrders: number }

export function listTables(tenantId: string) {
  return withTenant(tenantId, (db) => db.query<TableRow>(
    `select t.id, t.number, t.seats, q.token, q.active,
       (select count(*)::int from orders o where o.table_id=t.id and o.status in ('pending','confirmed','preparing','ready','served')) as "openOrders"
     from dining_tables t join table_qr_codes q on q.table_id=t.id and q.revoked_at is null
     where not t.archived order by t.number`));
}

const issueQr = (db: Db, tenantId: string, tableId: string) =>
  db.query("insert into table_qr_codes (tenant_id, table_id, token) values ($1,$2,$3)", [tenantId, tableId, randomToken(16)]);

export function createTable(tenantId: string, userId: string, number: number, seats: number) {
  return withTenant(tenantId, async (db) => {
    const [existing] = await db.query<{ id: string; archived: boolean }>("select id, archived from dining_tables where number=$1", [number]);
    if (existing && !existing.archived) throw new AppError("table_exists", `Table ${number} already exists.`, 409);
    let id = existing?.id;
    if (id) await db.query("update dining_tables set archived=false, seats=$2 where id=$1", [id, seats]);
    else [{ id }] = await db.query<{ id: string }>("insert into dining_tables (tenant_id, number, seats) values ($1,$2,$3) returning id", [tenantId, number, seats]);
    await issueQr(db, tenantId, id!);
    await audit(db, tenantId, userId, "table.create", "table", id!, { number });
  });
}

export function updateTable(tenantId: string, userId: string, id: string, action: "enable" | "disable" | "rotate" | "archive") {
  return withTenant(tenantId, async (db) => {
    const [table] = await db.query("select id from dining_tables where id=$1", [id]);
    if (!table) throw notFound("Table");
    if (action === "enable" || action === "disable")
      await db.query("update table_qr_codes set active=$2 where table_id=$1 and revoked_at is null", [id, action === "enable"]);
    else {
      await db.query("update table_qr_codes set revoked_at=now(), active=false where table_id=$1 and revoked_at is null", [id]);
      if (action === "rotate") await issueQr(db, tenantId, id);
      else await db.query("update dining_tables set archived=true where id=$1", [id]);
    }
    await audit(db, tenantId, userId, `table.${action}`, "table", id);
  });
}

/** Resolve a scanned token. It must belong to the tenant of the host it was opened on. */
export async function resolveQr(tenantId: string, token: string) {
  const [row] = await platformQuery<{ qrId: string; tableId: string; number: number }>(
    `select q.id as "qrId", t.id as "tableId", t.number from table_qr_codes q join dining_tables t on t.id=q.table_id
     where q.token=$1 and q.tenant_id=$2 and q.active and q.revoked_at is null and not t.archived`, [token, tenantId]);
  return row ?? null;
}
