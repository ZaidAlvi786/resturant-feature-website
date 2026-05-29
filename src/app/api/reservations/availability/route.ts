import { z } from "zod";
import { publicRoute, rateLimit } from "@/lib/api";
import { getAvailability } from "@/modules/reservations";

const query = z.object({ date: z.iso.date(), guests: z.coerce.number().int().min(1).max(30) });
export const GET = publicRoute(async ({ req, tenant }) => {
