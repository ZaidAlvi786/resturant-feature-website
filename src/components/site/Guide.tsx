"use client";
/** A short animated tour. It opens by itself once, on the home or menu page, and again from any "How it works" button. */
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { GuideId, GuideSection } from "@/modules/guide";

const SEEN = "guide-seen";
export const openGuide = (id?: GuideId) => window.dispatchEvent(new CustomEvent("guide", { detail: id }));

export function GuideButton({ id, className, children = "How it works" }: { id?: GuideId; className?: string; children?: React.ReactNode }) {
  return <button type="button" onClick={() => openGuide(id)} className={className}>{children}</button>;
}

const pop = (delay: number) => ({ initial: { opacity: 0, y: -34, scale: 1.3 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: "spring" as const, stiffness: 220, damping: 16, delay } });
const food = (name: string, delay: number, className: string) => <motion.img key={name} src={`/layers/${name}.webp`} alt="" className={`absolute ${className}`} {...pop(delay)} />;

/** One little moving picture per subject. */
function Art({ id }: { id: GuideId }) {
  if (id === "order") return <>{food("burger/bottom-bun", 0.1, "bottom-3 w-28")}{food("burger/lettuce", 0.35, "bottom-8 w-28")}{food("burger/patty", 0.6, "bottom-11 w-24")}{food("burger/cheese", 0.85, "bottom-14 w-[5.5rem]")}{food("burger/top-bun", 1.1, "bottom-[3.75rem] w-28")}</>;
  if (id === "pay")
    return (
      <div className="flex gap-3">
        {["💵 Cash", "💳 Card", "📱 Online"].map((label, i) => <motion.span key={label} className="rounded-card border border-line bg-bg px-3 py-4 text-sm font-semibold" {...pop(0.15 + i * 0.25)}>{label}</motion.span>)}
      </div>
    );
  if (id === "track")
    return (
      <div className="flex w-full max-w-64 items-start gap-2">
        {["Sent", "Accepted", "Cooking", "Ready"].map((label, i) => (
          <div key={label} className="flex-1 text-center text-[11px] font-semibold">
            <span className="block h-1.5 overflow-hidden rounded-full bg-line"><motion.span className="block h-full bg-accent" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ delay: 0.3 + i * 0.6, duration: 0.55 }} /></span>
            <motion.span className="mt-2 block" initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.6 }}>{label}</motion.span>
          </div>
        ))}
      </div>
    );
  if (id === "offers") return <>{food("more/cup", 0.15, "left-8 w-24")}{food("more/pour-blood-orange", 0.35, "left-[3.1rem] top-[3.4rem] w-14")}{food("more/garlic-knots", 0.55, "right-8 w-24")}<motion.span className="relative rounded-full bg-accent px-5 py-3 text-lg font-bold text-accent-ink shadow-xl" {...pop(0.9)}>% off</motion.span></>;
  if (id === "points")
    return (
      <>
        {Array.from({ length: 7 }, (_, i) => (
          <motion.span key={i} className="absolute flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-200 bg-amber-400 text-sm font-bold text-amber-900 shadow-lg"
            style={{ left: `${10 + i * 12}%` }} initial={{ y: -90, opacity: 0, rotate: -90 }} animate={{ y: 34 - (i % 3) * 12, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 170, damping: 11, delay: 0.15 + i * 0.12 }}>★</motion.span>
        ))}
      </>
    );
  if (id === "stamps")
    return (
      <div className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <motion.span key={i} className="flex h-10 w-10 items-center justify-center rounded-full bg-accent font-bold text-accent-ink" initial={{ scale: 2.2, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 17, delay: 0.2 + i * 0.18 }}>✓</motion.span>
        ))}
      </div>
    );
  return (
    <div className="flex gap-1 text-5xl text-amber-400">
      {Array.from({ length: 5 }, (_, i) => <motion.span key={i} {...pop(0.15 + i * 0.18)}>★</motion.span>)}
    </div>
  );
}

export function Guide({ sections }: { sections: GuideSection[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const still = useReducedMotion();
  const path = usePathname();
  const close = useCallback(() => {
    try { localStorage.setItem(SEEN, "1"); } catch { /* private browsing: it just opens again next visit */ }
    ref.current?.close();
    setAt(null);
  }, []);

  useEffect(() => {
    const show = (e: Event) => setAt(Math.max(0, sections.findIndex((s) => s.id === (e as CustomEvent).detail)));
    window.addEventListener("guide", show);
    return () => window.removeEventListener("guide", show);
  }, [sections]);
  // Once only, after the splash has gone, and never over a checkout or an order in progress.
  useEffect(() => {
    if (path !== "/" && path !== "/menu") return;
    const timer = setTimeout(() => {
      try { if (!localStorage.getItem(SEEN) && !document.querySelector("dialog[open]")) setAt(0); } catch { /* storage blocked */ }
    }, 2200);
    return () => clearTimeout(timer);
  }, [path]);
  useEffect(() => { if (at !== null && !ref.current?.open) ref.current?.showModal(); }, [at]);

  if (at === null) return null;
  const section = sections[at];
  const last = at === sections.length - 1;
  return (
    <dialog ref={ref} aria-labelledby="guide-title" data-lenis-prevent className="dialog" onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight" && !last) setAt(at + 1); if (e.key === "ArrowLeft" && at > 0) setAt(at - 1); }}>
      <div className="p-5">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>How it works · {at + 1} of {sections.length}</span>
          <button type="button" onClick={close} className="underline">Skip</button>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={section.id} initial={{ opacity: 0, x: still ? 0 : 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: still ? 0 : -40 }} transition={{ duration: 0.22 }}
            drag={still ? false : "x"} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
            onDragEnd={(_, i) => { if (i.offset.x < -60 && !last) setAt(at + 1); if (i.offset.x > 60 && at > 0) setAt(at - 1); }}>
            <div aria-hidden className="relative my-3 flex h-40 items-center justify-center overflow-hidden rounded-card bg-bg"><Art id={section.id} /></div>
            <h2 id="guide-title" className="h-display text-2xl">{section.title}</h2>
            <p className="mt-1 text-sm font-semibold text-accent">{section.summary}</p>
            <ul className="mt-3 max-h-[28dvh] space-y-2 overflow-y-auto text-sm">
              {section.rules.map((rule, i) => (
                <motion.li key={rule} className="flex gap-2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.07 }}>
                  <span aria-hidden className="text-accent">✓</span><span>{rule}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
        <div className="mt-4 flex justify-center gap-1.5">
          {sections.map((s, i) => <button key={s.id} type="button" aria-label={s.title} aria-current={i === at} onClick={() => setAt(i)} className={`h-2 rounded-full transition-all ${i === at ? "w-6 bg-accent" : "w-2 bg-line"}`} />)}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" onClick={() => setAt(at - 1)} disabled={at === 0}>Back</Button>
          <Link href="/how-it-works" onClick={close} className="text-xs text-muted underline">All the rules</Link>
          <Button type="button" variant="primary" onClick={() => (last ? close() : setAt(at + 1))}>{last ? "Got it" : "Next"}</Button>
        </div>
      </div>
    </dialog>
  );
}
