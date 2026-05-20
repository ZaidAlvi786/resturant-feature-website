import { z } from "zod";
import { body, managers, staffRoute } from "@/lib/api";
import { roleInput } from "@/modules/schemas";
import { changeRole, removeMember } from "@/modules/staff";

export const PATCH = staffRoute(managers, async ({ req, tenant, staff, params }) =>
  changeRole(tenant.id, staff, z.uuid().parse(params.id), (await body(req, roleInput)).role));
export const DELETE = staffRoute(managers, ({ tenant, staff, params }) => removeMember(tenant.id, staff, z.uuid().parse(params.id)));
