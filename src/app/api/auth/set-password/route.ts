import { body, publicRoute, rateLimit } from "@/lib/api";
import { setPasswordInput } from "@/modules/schemas";
import { setPasswordWithToken } from "@/modules/staff";

export const POST = publicRoute(async ({ req, tenant }) => {
