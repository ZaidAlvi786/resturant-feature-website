/** Promotions, reviews and analytics. */
import { withTenant } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { audit, readSettings } from "./settings";

export interface PromoRow {
  id: string; code: string; title: string; kind: string; value: number; minSubtotal: number; usedCount: number;
  active: boolean; banner: boolean; endsAt: string | null;
}
export const listPromos = (tenantId: string, publicOnly = false) =>
