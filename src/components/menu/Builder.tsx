"use client";
/** The live composer: ingredients land on the dish while a kitchen ticket keeps the running price. */
import { Button } from "@/components/ui/Button";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { DishArt, LayerSwatch } from "@/components/art/DishArt";
import { useCart } from "@/components/cart/CartProvider";
import { formatMoney } from "@/lib/money";
import { basePrice } from "@/modules/pricing";
import type { MenuItem } from "@/modules/types";
import { useSelection } from "./useSelection";

export function Builder({ item, currency }: { item: MenuItem; currency: string }) {
  const s = useSelection(item);
  const { open } = useCart();
  const [step, setStep] = useState(0);
  // A burger stays open while it is being built. The top bun is its own last step, so the finished burger is seen before ordering.
  const [lidFor, setLidFor] = useState<string[] | null>(null);
  const kind = item.art.split("|")[0];
  const lid = kind === "burger" ? "Add the top bun" : kind === "sandwich" ? "Add the top slice" : null;
  const needsLid = lid !== null && lidFor !== s.chosen; // any change to the fillings lifts it again
  const order = () => {
    if (!needsLid) { s.commit(); open(); return; }
    setLidFor(s.chosen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const group = item.groups[step];
  const size = item.variants.find((v) => v.id === s.variantId);
  const picked = item.groups.flatMap((g) => g.options.filter((o) => s.chosen.includes(o.id)));
  const scale = item.variants.length > 1 ? 0.82 + (0.18 * item.variants.findIndex((v) => v.id === s.variantId)) / (item.variants.length - 1) : 1;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/menu" className="text-sm text-muted">← Menu</Link>
          <h1 className="h-display text-4xl sm:text-5xl">{item.name}</h1>
          <p className="hidden max-w-md text-sm text-muted sm:block">{item.description}</p>
        </div>
        <div className="flex gap-1 rounded-card border border-line p-1">
          {item.variants.map((v) => (
            <Button key={v.id} aria-pressed={v.id === s.variantId} onClick={() => s.setVariant(v.id)} variant={v.id === s.variantId ? "primary" : "plain"} size="sm">{v.name}</Button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[1fr_1.4fr_0.9fr]">
        <div className="order-1 flex justify-center lg:order-2">
          <motion.div animate={{ scale }} transition={{ type: "spring", stiffness: 100, damping: 19 }} className="w-full max-w-[min(100%,36dvh)] self-center lg:max-w-md">
            <DishArt art={item.art} layers={s.layers} animate open={needsLid} label={`Your ${item.name}: ${picked.map((p) => p.name).join(", ") || "empty"}`} className="w-full" />
          </motion.div>
        </div>

        <section className="order-2 min-w-0 lg:order-1">
          <nav className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {item.groups.map((g, i) => {
              const n = g.options.filter((o) => s.chosen.includes(o.id)).length;
              return (
                <Button key={g.id} onClick={() => setStep(i)} aria-current={i === step} size="sm" className={`shrink-0 ${i === step ? "bg-ink text-bg" : "btn-ghost"}`}>
                  {g.name}{n > 0 && <span className="rounded-full bg-accent px-1.5 text-accent-ink">{n}</span>}
                </Button>
              );
            })}
          </nav>
          <AnimatePresence mode="wait">
            <motion.div key={group.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }}>
              <p className="my-2 text-sm text-muted">{group.max === 1 ? "Choose one" : `Tap to add, up to ${group.max}`}</p>
              <div className="grid grid-cols-3 gap-2 lg:grid-cols-2">
                {group.options.map((o) => {
                  const on = s.chosen.includes(o.id);
                  return (
                    <motion.button key={o.id} whileTap={{ scale: 0.94 }} aria-pressed={on} disabled={!o.available} onClick={() => s.toggle(group, o.id)}
                      className={`card flex flex-col items-center gap-1 p-2 text-center text-xs ${on ? "!border-accent ring-1 ring-accent" : ""}`}>
                      {o.layer && <LayerSwatch kind={kind} layer={o.layer} className="h-14 w-14" />}
                      <span className="font-semibold">{o.name}</span>
                      <span className="text-muted">{o.price ? `+${formatMoney(o.price, currency)}` : "Included"}</span>
                    </motion.button>
                  );
                })}
              </div>
              {step < item.groups.length - 1 && <Button variant="ghost" className="mt-3 w-full" onClick={() => setStep(step + 1)}>Next: {item.groups[step + 1].name}</Button>}
            </motion.div>
          </AnimatePresence>
        </section>

        <aside className="order-3 self-start bg-[#f7f2e7] p-4 font-mono text-xs text-[#26221c] shadow-xl lg:rotate-1">
          <p className="border-b border-dashed border-[#26221c]/40 pb-2 text-center font-bold uppercase tracking-widest">Kitchen ticket</p>
          <ul className="space-y-1 py-3">
            <li className="flex justify-between"><span>{item.name}{size ? `, ${size.name}` : ""}</span><span>{formatMoney(basePrice(item) + (size?.priceDelta ?? 0), currency)}</span></li>
            <AnimatePresence initial={false}>
              {picked.map((o) => (
                <motion.li key={o.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex justify-between overflow-hidden">
                  <span>+ {o.name}</span><span>{formatMoney(o.price, currency)}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <p className="flex justify-between border-t border-dashed border-[#26221c]/40 pt-2 text-sm font-bold"><span>Each</span><span>{formatMoney(s.unit, currency)}</span></p>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 p-3">
        <div className="mx-auto flex max-w-xl gap-3">
          <Button variant="primary" className="flex-1 justify-between" disabled={!item.available || !!s.missing} onClick={order}>
            <span>{!item.available ? "Sold out" : s.missing ? `Choose your ${s.missing.name.toLowerCase()}` : needsLid ? lid : "Add to order"}</span>
            <motion.span key={s.unit} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{formatMoney(s.unit, currency)}</motion.span>
          </Button>
        </div>
      </div>
    </div>
  );
}
