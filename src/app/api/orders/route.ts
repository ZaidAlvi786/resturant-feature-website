import { body, publicRoute, rateLimit } from "@/lib/api";
import { currentTable } from "@/lib/table-session";
import { createOrder } from "@/modules/orders";
import { orderInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
