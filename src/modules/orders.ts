import { withTenant, type Db } from "@/db/client";
import { AppError, notFound } from "@/lib/errors";
import { randomToken } from "@/lib/crypto";
import { clock } from "@/lib/clock";
import { publish } from "./events";
import { openStatus } from "./hours";
import { readMenu } from "./menu";
import { canTransition } from "./order-state";
import { priceLine, totalsFor } from "./pricing";
import { audit, readSettings } from "./settings";
import type { CartLine, OrderStatus, OrderType, PricedLine, Promo, Role, Settings, Totals } from "./types";

export interface TableContext { tableId: string; qrId: string }
export interface OrderRequest {
  type: OrderType; lines: CartLine[]; promoCode?: string; idempotencyKey: string;
  customerName?: string; customerPhone?: string; deliveryAddress?: string; notes?: string;
}

async function findPromo(db: Db, code: string | undefined, subtotal: number, lock: boolean): Promise<Promo | null> {
  if (!code) return null;
  const [promo] = await db.query<Promo>(
    `select code, title, kind, value, item_id as "itemId", min_subtotal as "minSubtotal" from promotions
     where code=$1 and active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
       and (max_uses is null or used_count < max_uses) ${lock ? "for update" : ""}`, [code.trim().toUpperCase()]);
