import { z } from "zod";
import { body, everyone, staffRoute } from "@/lib/api";
import { changeStatus } from "@/modules/orders";
import { statusChange } from "@/modules/schemas";

export const PATCH = staffRoute(everyone, async ({ req, tenant, staff, params }) =>
  changeStatus(tenant.id, staff, z.uuid().parse(params.id), await body(req, statusChange)));
