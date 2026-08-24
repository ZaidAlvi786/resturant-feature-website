"use client";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { unitPrice } from "@/modules/pricing";
import type { AddOnGroup, MenuItem } from "@/modules/types";

/** Shared state for customising an item, used by the item sheet and the live builder. */
export function useSelection(item: MenuItem) {
  const { add } = useCart();
  const [variantId, setVariant] = useState((item.variants.find((v) => v.isDefault) ?? item.variants[0])?.id ?? null);
  const [chosen, setChosen] = useState<string[]>(() =>
    item.groups.flatMap((g) => (item.builder ? [] : g.options.filter((o) => o.available).slice(0, g.min).map((o) => o.id))));
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  const toggle = (group: AddOnGroup, id: string) =>
    setChosen((all) => {
      const inGroup = group.options.filter((o) => all.includes(o.id)).map((o) => o.id);
      if (all.includes(id)) return group.min === 1 && group.max === 1 ? all : all.filter((x) => x !== id);
      if (group.max === 1) return [...all.filter((x) => !inGroup.includes(x)), id];
      return inGroup.length >= group.max ? all : [...all, id];
    });

  const options = item.groups.flatMap((g) => g.options).filter((o) => chosen.includes(o.id));
  const missing = item.groups.find((g) => g.options.filter((o) => chosen.includes(o.id)).length < g.min);
  const unit = unitPrice(item, variantId, chosen);

  return {
    variantId, setVariant, chosen, toggle, quantity, setQuantity, notes, setNotes, unit, missing,
    layers: options.flatMap((o) => (o.layer ? [o.layer] : [])),
    commit() {
      const size = item.variants.find((v) => v.id === variantId)?.name;
      add({ itemId: item.id, variantId, addOnIds: chosen, quantity, notes: notes.trim() || undefined, name: item.name,
        detail: [size, ...options.map((o) => o.name)].filter(Boolean).join(" · "), preview: unit });
    },
  };
}
