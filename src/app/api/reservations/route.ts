import { body, publicRoute, rateLimit } from "@/lib/api";
import { createReservation } from "@/modules/reservations";
import { reservationInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "reservation", 5, 600);
  return createReservation(tenant.id, await body(req, reservationInput));
});
