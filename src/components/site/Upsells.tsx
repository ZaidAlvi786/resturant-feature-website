"use client";
/** "Add a side or a drink?" Shows what the cart is missing, and says what a meal deal would save. */
import { DishImage } from "@/components/art/DishArt";
import { useCart } from "@/components/cart/CartProvider";
import { formatMoney } from "@/lib/money";
import type { Course } from "@/modules/types";

export interface Suggestion { itemId: string; variantId: string | null; name: string; size: string; price: number; art: string; images: string[]; course: Course }
const order: Course[] = ["side", "drink", "dessert"];

export function Upsells({ suggestions, courses, mealDeal }: { suggestions: Suggestion[]; courses: Record<string, Course>; mealDeal: number }) {
  const { lines, add, currency } = useCart();
  const have = new Set(lines.map((l) => courses[l.itemId]));
  const missing = order.filter((c) => !have.has(c));
  const picks = missing.flatMap((c) => suggestions.filter((s) => s.course === c).slice(0, c === "dessert" ? 1 : 2)).slice(0, 4);
  const needs = (["main", "side", "drink"] as const).filter((c) => !have.has(c)).map((c) => (c === "main" ? "a main" : `a ${c}`));
  if (!lines.length || !picks.length) return null;
  return (
    <div className="pt-2">
      <h2 className="h-display text-xl">Goes well with it</h2>
      {mealDeal > 0 && (
        <p className="mb-2 text-sm text-accent">{needs.length ? `Add ${needs.join(" and ")} for a ${mealDeal}% meal deal.` : `Meal deal: ${mealDeal}% off your main, side and drink.`}</p>
      )}
      <ul className="stagger mt-2 grid grid-cols-2 gap-2">
        {picks.map((s) => (
          <li key={s.itemId}>
            <button type="button" className="card lift flex w-full items-center gap-2 overflow-hidden p-2 text-left"
              onClick={() => add({ itemId: s.itemId, variantId: s.variantId, addOnIds: [], quantity: 1, name: s.name, detail: s.size, preview: s.price })}>
              <DishImage item={s} sizes="48px" className="h-12 w-12 shrink-0" />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.name}</span><span className="text-xs text-muted">+ {formatMoney(s.price, currency)}</span></span>
              <span aria-hidden className="plus text-lg text-accent">+</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
