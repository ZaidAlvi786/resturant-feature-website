import { body, floor, managers, staffRoute } from "@/lib/api";
import { tableInput } from "@/modules/schemas";
import { createTable, listTables } from "@/modules/tables";

export const GET = staffRoute(floor, ({ tenant }) => listTables(tenant.id));
