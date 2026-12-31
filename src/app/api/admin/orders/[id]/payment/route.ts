import { z } from "zod";
import { body, floor, staffRoute } from "@/lib/api";
import { recordPayment } from "@/modules/payments";

export const POST = staffRoute(floor, async ({ req, tenant, staff, params }) =>
  recordPayment(tenant.id, staff.userId, z.uuid().parse(params.id), (await body(req, z.object({ method: z.enum(["cash", "card"]) }))).method));
