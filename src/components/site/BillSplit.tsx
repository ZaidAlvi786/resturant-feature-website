"use client";
import { useState } from "react";
import { Stepper } from "@/components/ui/Choice";
import { formatMoney } from "@/lib/money";

export function BillSplit({ total, currency }: { total: number; currency: string }) {
  const [people, setPeople] = useState(2);
  // Rounded up, so the shares never add up to less than the bill.
  return (
    <div className="card mt-4 flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
      <span><b>Split the bill</b><span className="block text-muted">{formatMoney(Math.ceil(total / people), currency)} each</span></span>
      <Stepper label="person" value={people} min={2} max={20} onChange={setPeople} />
    </div>
  );
}
