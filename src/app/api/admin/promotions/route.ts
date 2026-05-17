import { z } from "zod";
import { body, managers, staffRoute } from "@/lib/api";
import { createPromo, listPromos, setPromoActive } from "@/modules/business";
import { promoInput } from "@/modules/schemas";

export const GET = staffRoute(managers, ({ tenant }) => listPromos(tenant.id));
