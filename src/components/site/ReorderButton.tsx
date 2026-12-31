"use client";
import { useState } from "react";
import { useCart, type StoredLine } from "@/components/cart/CartProvider";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/client";

/** Puts a past order's dishes back in the cart, at today's prices. */
export function ReorderButton({ token, className }: { token: string; className?: string }) {
  const { add, open } = useCart();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function again() {
    setBusy(true);
    setNote("");
    try {
      const { lines, missing } = await api<{ lines: Omit<StoredLine, "key">[]; missing: number }>(`/api/orders/${token}/reorder`);
      lines.forEach(add);
      if (missing) setNote(lines.length ? `${missing} dish${missing > 1 ? "es are" : " is"} no longer available.` : "Those dishes aren’t available right now.");
      if (lines.length) open();
    } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  }
  return (
    <div className={className}>
      <Button variant="ghost" size="sm" busy={busy} onClick={again}>Order again</Button>
      {note && <p role="status" className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}
