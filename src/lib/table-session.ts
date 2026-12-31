import { cookies } from "next/headers";
import { resolveQr } from "@/modules/tables";
import { platformQuery } from "@/db/client";
import { unsign } from "./crypto";

export const TABLE_COOKIE = "table_session";
export const TABLE_TTL = 60 * 60 * 4;
/** `visit` ties one guest's orders into a single bill. */
export interface TableSession { tenantId: string; tableId: string; qrId: string; visit?: string }

/** The current visitor's table, if their signed cookie still points at a live QR code of this tenant. */
export async function currentTable(tenantId: string) {
  const data = unsign<TableSession>((await cookies()).get(TABLE_COOKIE)?.value);
  if (!data || data.tenantId !== tenantId) return null;
  const [q] = await platformQuery<{ token: string }>("select token from table_qr_codes where id=$1 and tenant_id=$2", [data.qrId, tenantId]);
  const table = q && (await resolveQr(tenantId, q.token));
  return table ? { tableId: table.tableId, qrId: table.qrId, number: table.number, visit: data.visit ?? null } : null;
}
