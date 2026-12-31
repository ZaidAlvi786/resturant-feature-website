import { z } from "zod";
import { body, managers, staffRoute } from "@/lib/api";
import { allReviews, publishReview } from "@/modules/extras";

export const GET = staffRoute(managers, ({ tenant }) => allReviews(tenant.id));
export const PATCH = staffRoute(managers, async ({ req, tenant, staff }) => {
  const { id, published } = await body(req, z.object({ id: z.uuid(), published: z.boolean() }));
  await publishReview(tenant.id, staff.userId, id, published);
});
