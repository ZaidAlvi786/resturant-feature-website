/** Promotions, reviews and analytics. */
import { withTenant } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { audit, readSettings } from "./settings";

export interface PromoRow {
