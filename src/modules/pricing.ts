/** Pure pricing rules. The server is authoritative; the browser reuses `unitPrice` only for previews. */
import { AppError } from "@/lib/errors";
import { bps } from "@/lib/money";
import type { CartLine, Menu, MenuItem, OrderType, PricedLine, Promo, Settings, Totals } from "./types";

export const basePrice = (item: Pick<MenuItem, "price" | "discountPercent">) =>
  item.price - Math.round((item.price * item.discountPercent) / 100);

export function unitPrice(item: MenuItem, variantId: string | null | undefined, addOnIds: string[]) {
  const variant = item.variants.find((v) => v.id === variantId);
