import { z } from "zod";
import { body, floor, staffRoute } from "@/lib/api";
import { listReservations, setReservationStatus } from "@/modules/reservations";

export const GET = staffRoute(floor, ({ tenant }) => listReservations(tenant.id));
export const PATCH = staffRoute(floor, async ({ req, tenant, staff }) => {
  const { id, status } = await body(req, z.object({ id: z.uuid(), status: z.enum(["confirmed", "declined", "cancelled"]) }));
  await setReservationStatus(tenant.id, staff.userId, id, status);
});
