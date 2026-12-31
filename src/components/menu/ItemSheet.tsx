"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { DishArt } from "@/components/art/DishArt";
import { formatMoney } from "@/lib/money";
import type { MenuItem } from "@/modules/types";
import { useSelection } from "./useSelection";

export function ItemSheet({ item, currency, onClose }: { item: MenuItem; currency: string; onClose(): void }) {
  const s = useSelection(item);
  const [image, setImage] = useState(0);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", esc); };
  }, [onClose]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} data-lenis-prevent className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-6">
      <motion.div role="dialog" aria-modal="true" aria-label={item.name} initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[20px] bg-bg text-ink sm:rounded-card md:flex-row">
        <div className="relative flex shrink-0 flex-col items-center justify-center bg-surface p-4 md:w-2/5">
          {item.images.length ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.images[image]} alt={item.name} className="sheet-photo h-44 w-full rounded-card object-cover md:h-72" />
          ) : <DishArt art={item.art} layers={s.layers} animate label={item.name} className="h-44 w-44 md:h-64 md:w-64" />}
          {item.images.length > 1 && (
            <div className="mt-2 flex gap-2">
              {item.images.map((u, i) => <button key={u} aria-label={`Photo ${i + 1}`} onClick={() => setImage(i)} className={`h-2 w-2 rounded-full ${i === image ? "bg-accent" : "bg-line"}`} />)}
            </div>
          )}
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="sheet-body flex-1 space-y-5 overflow-y-auto p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="h-display text-3xl">{item.name}</h2>
              <button className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
            </div>
            <p className="text-sm text-muted">{item.description}</p>
            <dl className="grid gap-1 text-xs text-muted">
              {item.prepMinutes && <div>Usual preparation: about {item.prepMinutes} min</div>}
              {item.ingredients.length > 0 && <div>Ingredients: {item.ingredients.join(", ")}</div>}
              {item.allergens.length > 0 && <div><b className="text-ink">Allergens:</b> {item.allergens.join(", ")}</div>}
              {item.diet.length > 0 && <div className="flex gap-1">{item.diet.map((d) => <span key={d} className="rounded-full border border-line px-2">{d}</span>)}</div>}
            </dl>
            {item.variants.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Size</legend>
                <div className="flex flex-wrap gap-2">
                  {item.variants.map((v) => (
                    <button key={v.id} aria-pressed={v.id === s.variantId} onClick={() => s.setVariant(v.id)} className={`btn btn-sm ${v.id === s.variantId ? "btn-primary" : "btn-ghost"}`}>{v.name}</button>
                  ))}
                </div>
              </fieldset>
            )}
            {item.groups.map((g) => (
              <fieldset key={g.id}>
                <legend className="mb-2 text-sm font-semibold">{g.name} <span className="font-normal text-muted">{g.min ? "· required" : `· up to ${g.max}`}</span></legend>
                <div className="space-y-1">
                  {g.options.map((o) => (
                    <label key={o.id} className="flex min-h-11 items-center gap-3 rounded-card border border-line px-3 text-sm has-checked:border-accent">
                      <input type={g.min === 1 && g.max === 1 ? "radio" : "checkbox"} className="accent-(--accent)" checked={s.chosen.includes(o.id)} disabled={!o.available} onChange={() => s.toggle(g, o.id)} />
                      <span className="flex-1">{o.name}{!o.available && " (sold out)"}</span>
                      {o.price > 0 && <span className="text-muted">+{formatMoney(o.price, currency)}</span>}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="block"><span className="label">Note for the kitchen</span><input className="field" maxLength={200} value={s.notes} onChange={(e) => s.setNotes(e.target.value)} /></label>
          </div>
          <footer className="flex gap-3 border-t border-line p-4">
            <div className="flex items-center gap-2">
              <button aria-label="Less" className="btn btn-ghost btn-sm" disabled={s.quantity <= 1} onClick={() => s.setQuantity(s.quantity - 1)}>−</button>
              <span className="w-6 text-center font-semibold">{s.quantity}</span>
              <button aria-label="More" className="btn btn-ghost btn-sm" disabled={s.quantity >= 50} onClick={() => s.setQuantity(s.quantity + 1)}>+</button>
            </div>
            <button className="btn btn-primary flex-1 justify-between" disabled={!item.available || !!s.missing} onClick={() => { s.commit(); onClose(); }}>
              <span>{!item.available ? "Sold out" : s.missing ? `Choose ${s.missing.name.toLowerCase()}` : "Add to order"}</span>
              <span>{formatMoney(s.unit * s.quantity, currency)}</span>
            </button>
          </footer>
        </div>
      </motion.div>
    </motion.div>
  );
}
