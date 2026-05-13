import { body, everyone, rateLimit, staffRoute } from "@/lib/api";
import { changePasswordInput } from "@/modules/schemas";
import { changeOwnPassword } from "@/modules/staff";

export const POST = staffRoute(everyone, async ({ req, tenant, staff }) => {
