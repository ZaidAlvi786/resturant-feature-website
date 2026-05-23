import { body, floor, managers, staffRoute } from "@/lib/api";
import { tableInput } from "@/modules/schemas";
import { createTable, listTables } from "@/modules/tables";

export const GET = staffRoute(floor, ({ tenant }) => listTables(tenant.id));
export const POST = staffRoute(managers, async ({ req, tenant, staff }) => {
  const { number, seats } = await body(req, tableInput);
  await createTable(tenant.id, staff.userId, number, seats);
});
