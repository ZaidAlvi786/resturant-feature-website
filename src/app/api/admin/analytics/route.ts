import { z } from "zod";
import { managers, staffRoute } from "@/lib/api";
import { getAnalytics } from "@/modules/business";

export const GET = staffRoute(managers, ({ req, tenant }) =>
  getAnalytics(tenant.id, z.coerce.number().int().min(1).max(90).parse(new URL(req.url).searchParams.get("days") ?? 7)));
