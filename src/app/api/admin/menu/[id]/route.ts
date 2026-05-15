import { z } from "zod";
import { body, floor, managers, staffRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { patchItem, saveItem } from "@/modules/menu";
import { itemInput } from "@/modules/schemas";

export const PUT = staffRoute(managers, async ({ req, tenant, staff, params }) =>
  saveItem(tenant.id, staff.userId, await body(req, itemInput), z.uuid().parse(params.id)));

