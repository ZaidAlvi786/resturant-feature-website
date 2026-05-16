import { z } from "zod";
import { everyone, staffRoute } from "@/lib/api";
import { listOrders } from "@/modules/orders";
import { orderStatus, orderType } from "@/modules/schemas";

const filter = z.object({
