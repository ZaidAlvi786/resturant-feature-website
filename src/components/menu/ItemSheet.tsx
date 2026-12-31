"use client";
import { Checkbox, Radio, RadioGroup, Stepper } from "@/components/ui/Choice";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { DishArt, Photograph } from "@/components/art/DishArt";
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
            <Photograph src={item.images[image]} alt={item.name} sizes="(min-width: 768px) 320px, 100vw" loading="eager" className="sheet-photo h-44 w-full rounded-card object-cover md:h-72" />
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
              <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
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
                    <Button key={v.id} aria-pressed={v.id === s.variantId} onClick={() => s.setVariant(v.id)} variant={v.id === s.variantId ? "primary" : "ghost"} size="sm">{v.name}</Button>
                  ))}
                </div>
              </fieldset>
            )}
            {item.groups.map((g) => (
              <fieldset key={g.id}>
                <legend className="mb-2 text-sm font-semibold">{g.name} <span className="font-normal text-muted">{g.min ? "· required" : `· up to ${g.max}`}</span></legend>
                <OptionList group={g} chosen={s.chosen} toggle={(id) => s.toggle(g, id)}>
                  {(o, control) => (
                    <label key={o.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-card border border-line px-3 text-sm transition-colors has-data-[state=checked]:border-accent has-data-[state=checked]:bg-accent/10">
                      {control}
                      <span className="flex-1">{o.name}{!o.available && " (sold out)"}</span>
                      {o.price > 0 && <span className="text-muted">+{formatMoney(o.price, currency)}</span>}
                    </label>
                  )}
                </OptionList>
              </fieldset>
            ))}
            <Field label="Note for the kitchen"><Input maxLength={200} value={s.notes} onChange={(e) => s.setNotes(e.target.value)} /></Field>
          </div>
          <footer className="flex gap-3 border-t border-line p-4">
            <Stepper label={item.name} value={s.quantity} min={1} onChange={s.setQuantity} />
            <Button variant="primary" className="flex-1 justify-between" disabled={!item.available || !!s.missing} onClick={() => { s.commit(); onClose(); }}>
              <span>{!item.available ? "Sold out" : s.missing ? `Choose ${s.missing.name.toLowerCase()}` : "Add to order"}</span>
              <span>{formatMoney(s.unit * s.quantity, currency)}</span>
            </Button>
          </footer>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** A required single choice is a radio group; anything else is a set of checkboxes. */
function OptionList({ group, chosen, toggle, children }: {
  group: MenuItem["groups"][number]; chosen: string[]; toggle(id: string): void;
  children(option: MenuItem["groups"][number]["options"][number], control: React.ReactNode): React.ReactNode;
}) {
  if (group.min === 1 && group.max === 1)
    return (
      <RadioGroup aria-label={group.name} className="space-y-1" value={group.options.find((o) => chosen.includes(o.id))?.id ?? ""} onValueChange={toggle}>
        {group.options.map((o) => children(o, <Radio value={o.id} disabled={!o.available} />))}
      </RadioGroup>
    );
  return <div className="space-y-1">{group.options.map((o) => children(o, <Checkbox checked={chosen.includes(o.id)} disabled={!o.available} onCheckedChange={() => toggle(o.id)} />))}</div>;
}
