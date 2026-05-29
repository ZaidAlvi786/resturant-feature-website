import { z } from "zod";
import { publicRoute, rateLimit } from "@/lib/api";
import { getAvailability } from "@/modules/reservations";

const query = z.object({ date: z.iso.date(), guests: z.coerce.number().int().min(1).max(30) });
export const GET = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "availability", 120, 60);
  const { date, guests } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  return getAvailability(tenant.id, date, guests);
});
