import { body, managers, rateLimit, staffRoute } from "@/lib/api";
import { passwordLink } from "@/lib/links";
import { staffInput } from "@/modules/schemas";
import { addMember, listStaff } from "@/modules/staff";

export const GET = staffRoute(managers, ({ tenant }) => listStaff(tenant.id));
export const POST = staffRoute(managers, async ({ req, tenant, staff }) => {
