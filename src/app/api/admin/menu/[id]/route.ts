import { z } from "zod";
import { body, floor, managers, staffRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { patchItem, saveItem } from "@/modules/menu";
import { itemInput } from "@/modules/schemas";

export const PUT = staffRoute(managers, async ({ req, tenant, staff, params }) =>
  saveItem(tenant.id, staff.userId, await body(req, itemInput), z.uuid().parse(params.id)));

const patch = z.object({ available: z.boolean().optional(), featured: z.boolean().optional(), archived: z.boolean().optional() });
export const PATCH = staffRoute(floor, async ({ req, tenant, staff, params }) => {
  const changes = await body(req, patch);
  // Floor staff may mark an item sold out; anything else needs a manager.
  if (staff.role === "staff" && (changes.featured !== undefined || changes.archived !== undefined))
    throw new AppError("forbidden", "Your role doesn't allow this.", 403);
  await patchItem(tenant.id, staff.userId, z.uuid().parse(params.id), changes);
});
