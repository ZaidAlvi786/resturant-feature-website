"use client";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { formatMoney } from "@/lib/money";
import type { CartLine } from "@/modules/types";

/** `preview` is what the customer saw when adding. The server re-prices everything at checkout. */
export type StoredLine = CartLine & { key: string; name: string; detail: string; preview: number };
interface Cart {
  lines: StoredLine[]; ready: boolean; currency: string; tableNumber: number | null;
  add(line: Omit<StoredLine, "key">): void; setQuantity(key: string, quantity: number): void; clear(): void; open(): void;
}
const CartContext = createContext<Cart | null>(null);
export const useCart = () => useContext(CartContext)!;

export function CartProvider({ children, currency, tableNumber }: { children: React.ReactNode; currency: string; tableNumber: number | null }) {
  const [lines, setLines] = useState<StoredLine[]>([]);
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState("");
  const [flight, setFlight] = useState<{ id: number; x: number; y: number; to: { x: number; y: number } } | null>(null);
  const tapped = useRef<{ x: number; y: number } | null>(null);
  const still = useReducedMotion();
  useEffect(() => {
    const note = (e: PointerEvent) => { tapped.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("pointerdown", note);
    return () => window.removeEventListener("pointerdown", note);
  }, []);

  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem("cart") ?? "[]")); } catch { /* ignore a corrupt cart */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("cart", JSON.stringify(lines)); }, [lines, ready]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2200); return () => clearTimeout(t); }, [toast]);

  const cart = useMemo<Cart>(() => ({
    lines, ready, currency, tableNumber,
    add(line) {
      const key = [line.itemId, line.variantId, [...line.addOnIds].sort(), line.notes].join("|");
      setLines((all) => all.some((l) => l.key === key)
        ? all.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, l.quantity + line.quantity) } : l))
        : [...all, { ...line, key }]);
      setToast(`${line.name} added`);
      const from = tapped.current;
      // The bar sits bottom-right on wide screens and spans the bottom on phones.
      if (from) setFlight({ id: Date.now(), ...from, to: { x: window.innerWidth >= 640 ? window.innerWidth - 320 : 44, y: window.innerHeight - 40 } });
    },
    setQuantity: (key, q) => setLines((all) => (q < 1 ? all.filter((l) => l.key !== key) : all.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, q) } : l)))),
    clear: () => setLines([]),
    open: () => setDrawer(true),
  }), [lines, ready, currency, tableNumber]);

  const path = usePathname();
  // Checkout and the builder have their own bottom actions.
  const showBar = path !== "/checkout" && !path.startsWith("/build/") && !path.startsWith("/order/");
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const subtotal = lines.reduce((s, l) => s + l.preview * l.quantity, 0);

  return (
    <MotionConfig reducedMotion="user">
      <CartContext.Provider value={cart}>
        {children}
        {flight && !still && (
          <motion.span key={flight.id} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[60] -ml-3 -mt-3 h-6 w-6 rounded-full border-2 border-accent-ink bg-accent shadow-lg"
            initial={{ x: flight.x, y: flight.y, scale: 1.3 }} animate={{ x: flight.to.x, y: flight.to.y, scale: 0.5 }}
            transition={{ duration: 0.65, x: { ease: "linear", duration: 0.65 }, y: { ease: [0.5, -0.4, 0.8, 0.6], duration: 0.65 } }}
            onAnimationComplete={() => setFlight(null)} />
        )}
        <AnimatePresence>
          {toast && (
            <motion.div role="status" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}
              className="fixed left-1/2 top-4 z-[60] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-bg shadow-lg">
              ✓ {toast}
            </motion.div>
          )}
          {count > 0 && !drawer && showBar && (
            <motion.button key="bar" initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} onClick={() => setDrawer(true)}
              className="btn btn-primary fixed inset-x-4 bottom-4 z-40 justify-between shadow-2xl sm:left-auto sm:right-6 sm:w-80">
              <motion.span key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="rounded-full bg-accent-ink px-2 text-accent">{count}</motion.span>
              <span>View order</span>
              <span>{formatMoney(subtotal, currency)}</span>
            </motion.button>
          )}
          {drawer && (
            <motion.div key="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent className="fixed inset-0 z-50 bg-black/55" onClick={() => setDrawer(false)}>
              <motion.aside role="dialog" aria-label="Your order" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}
                onClick={(e) => e.stopPropagation()} className="ml-auto flex h-full w-full max-w-md flex-col bg-bg text-ink">
                <header className="flex items-center justify-between border-b border-line p-4">
                  <h2 className="h-display text-2xl">Your order</h2>
                  <button className="btn btn-ghost btn-sm" onClick={() => setDrawer(false)}>Close</button>
                </header>
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {!lines.length && <p className="py-16 text-center text-muted">Nothing here yet.</p>}
                  <CartLines />
                </div>
                {lines.length > 0 && (
                  <footer className="space-y-3 border-t border-line p-4">
                    <div className="flex justify-between text-sm"><span className="text-muted">Subtotal</span><b>{formatMoney(subtotal, currency)}</b></div>
                    <Link href="/checkout" className="btn btn-primary w-full" onClick={() => setDrawer(false)}>Review and place order</Link>
                  </footer>
                )}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>
      </CartContext.Provider>
    </MotionConfig>
  );
}

export function CartLines() {
  const { lines, setQuantity, currency } = useCart();
  return (
    <>
      {lines.map((l) => (
        <div key={l.key} className="card flex items-start justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="font-semibold">{l.name}</p>
            {l.detail && <p className="text-xs text-muted">{l.detail}</p>}
            {l.notes && <p className="text-xs italic text-muted">“{l.notes}”</p>}
            <p className="mt-1 text-sm">{formatMoney(l.preview * l.quantity, currency)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button aria-label={`One less ${l.name}`} className="btn btn-ghost btn-sm" onClick={() => setQuantity(l.key, l.quantity - 1)}>−</button>
            <span className="w-5 text-center text-sm font-semibold">{l.quantity}</span>
            <button aria-label={`One more ${l.name}`} className="btn btn-ghost btn-sm" onClick={() => setQuantity(l.key, l.quantity + 1)}>+</button>
          </div>
        </div>
      ))}
    </>
  );
}
