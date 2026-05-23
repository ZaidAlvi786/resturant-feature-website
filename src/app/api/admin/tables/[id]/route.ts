import { z } from "zod";
import { body, managers, staffRoute } from "@/lib/api";
import { updateTable } from "@/modules/tables";

export const PATCH = staffRoute(managers, async ({ req, tenant, staff, params }) => {
  const { action } = await body(req, z.object({ action: z.enum(["enable", "disable", "rotate", "archive"]) }));
  await updateTable(tenant.id, staff.userId, z.uuid().parse(params.id), action);
});
