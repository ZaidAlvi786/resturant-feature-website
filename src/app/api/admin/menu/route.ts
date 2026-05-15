import { body, floor, managers, staffRoute } from "@/lib/api";
import { getMenu, saveItem } from "@/modules/menu";
import { itemInput } from "@/modules/schemas";

export const GET = staffRoute(floor, ({ tenant }) => getMenu(tenant.id));
export const POST = staffRoute(managers, async ({ req, tenant, staff }) => saveItem(tenant.id, staff.userId, await body(req, itemInput)));
