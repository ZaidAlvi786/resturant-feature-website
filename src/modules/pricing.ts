/** Pure pricing rules. The server is authoritative; the browser reuses `unitPrice` only for previews. */
import { AppError } from "@/lib/errors";
import { bps } from "@/lib/money";
import type { CartLine, Menu, MenuItem, OrderType, PricedLine, Promo, Settings, Totals } from "./types";

export const basePrice = (item: Pick<MenuItem, "price" | "discountPercent">) =>
  item.price - Math.round((item.price * item.discountPercent) / 100);

export function unitPrice(item: MenuItem, variantId: string | null | undefined, addOnIds: string[]) {
  const variant = item.variants.find((v) => v.id === variantId);
  const extras = item.groups.flatMap((g) => g.options).filter((o) => addOnIds.includes(o.id));
  return basePrice(item) + (variant?.priceDelta ?? 0) + extras.reduce((sum, o) => sum + o.price, 0);
}

export function priceLine(menu: Menu, line: CartLine): PricedLine {
  const item = menu.items.find((i) => i.id === line.itemId);
  if (!item) throw new AppError("item_unavailable", "An item in your cart is no longer on the menu. Remove it and try again.", 409);
  if (!item.available) throw new AppError("item_unavailable", `${item.name} is currently unavailable.`, 409);

  const variant = item.variants.find((v) => v.id === line.variantId);
  if (item.variants.length > 0 && !variant) throw new AppError("invalid_selection", `Choose a size for ${item.name}.`);
  if (item.variants.length === 0 && line.variantId) throw new AppError("invalid_selection", `${item.name} has no sizes.`);

  const chosen = new Set(line.addOnIds);
  if (chosen.size !== line.addOnIds.length) throw new AppError("invalid_selection", "Duplicate option selected.");
  const modifiers: PricedLine["modifiers"] = [];
  for (const group of item.groups) {
    const picked = group.options.filter((o) => chosen.has(o.id));
    if (picked.some((o) => !o.available)) throw new AppError("item_unavailable", `An option for ${item.name} is sold out.`, 409);
    if (picked.length < group.min) throw new AppError("invalid_selection", `${item.name}: choose at least ${group.min} from ${group.name}.`);
    if (picked.length > group.max) throw new AppError("invalid_selection", `${item.name}: choose at most ${group.max} from ${group.name}.`);
    for (const o of picked) {
      modifiers.push({ group: group.name, name: o.name, price: o.price });
      chosen.delete(o.id);
    }
  }
  if (chosen.size) throw new AppError("invalid_selection", `Unknown option for ${item.name}. Customise it again.`, 409);

  const unit = basePrice(item) + (variant?.priceDelta ?? 0) + modifiers.reduce((s, m) => s + m.price, 0);
  return {
    itemId: item.id,
    name: item.name,
    categoryName: menu.categories.find((c) => c.id === item.categoryId)?.name ?? "",
    variantName: variant?.name ?? null,
    unitPrice: unit,
    quantity: line.quantity,
    lineTotal: unit * line.quantity,
    notes: line.notes?.trim() || null,
    modifiers,
    prepMinutes: item.prepMinutes,
    course: menu.categories.find((c) => c.id === item.categoryId)?.course ?? "main",
  };
}

export function discountFor(lines: PricedLine[], subtotal: number, promo: Promo | null): number {
  if (!promo || subtotal < promo.minSubtotal) return 0;
  if (promo.kind === "percent") return Math.round((subtotal * promo.value) / 100);
  if (promo.kind === "fixed") return Math.min(promo.value, subtotal);
  // Buy one get one: every second unit of the item is free, cheapest units first.
  const units = lines
    .filter((l) => l.itemId === promo.itemId)
    .flatMap((l) => Array<number>(l.quantity).fill(l.unitPrice))
    .sort((a, b) => a - b);
  return units.slice(0, Math.floor(units.length / 2)).reduce((s, p) => s + p, 0);
}

/** Percent off each complete main + side + drink, taking the dearest of each first. */
export function mealDealFor(lines: PricedLine[], percent: number): number {
  if (!percent) return 0;
  const units = (course: PricedLine["course"]) => lines.filter((l) => l.course === course)
    .flatMap((l) => Array<number>(l.quantity).fill(l.unitPrice)).sort((a, b) => b - a);
  const [mains, sides, drinks] = [units("main"), units("side"), units("drink")];
  const meals = Math.min(mains.length, sides.length, drinks.length);
  const value = [mains, sides, drinks].reduce((sum, list) => sum + list.slice(0, meals).reduce((s, p) => s + p, 0), 0);
  return Math.round((value * percent) / 100);
}

export interface Offer { label: string; amount: number }

export function totalsFor(
  lines: PricedLine[],
  settings: Pick<Settings, "taxBps" | "serviceBps" | "deliveryFee">,
  type: OrderType,
  promo: Promo | null,
  offers: Offer[] = [],
  // Points are the guest's own, so they come off on top of whichever offer wins.
  points: Offer | null = null,
): Totals {
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  // Offers don't stack: the guest gets whichever single one is worth most.
  const best = [{ label: promo?.title ?? "", amount: discountFor(lines, subtotal, promo) }, ...offers]
    .reduce((a, b) => (b.amount > a.amount ? b : a));
  const offer = Math.min(best.amount, subtotal);
  const redeemed = Math.min(points?.amount ?? 0, subtotal - offer);
  const discount = offer + redeemed;
  const discountLabel = [offer > 0 ? best.label : "", redeemed > 0 ? points!.label : ""].filter(Boolean).join(" + ") || null;
  const serviceCharge = type === "dine_in" ? bps(subtotal - discount, settings.serviceBps) : 0;
  const deliveryFee = type === "delivery" ? settings.deliveryFee : 0;
  const tax = bps(subtotal - discount + serviceCharge + deliveryFee, settings.taxBps);
  return { subtotal, discount, discountLabel, serviceCharge, deliveryFee, tax, total: subtotal - discount + serviceCharge + deliveryFee + tax };
}
