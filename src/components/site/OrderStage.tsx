"use client";
/** A picture of where the order is: a ticket waiting, each dish being put together and cooked, then ready at the pass.
 *  It illustrates the status the kitchen set; it is not a live view of the food. */
/* eslint-disable @next/next/no-img-element */
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { DishArt } from "@/components/art/DishArt";
import { isPlate, plateImage } from "@/components/art/Plate";
import { chipLabel, recipeFor, stepLabel } from "@/components/art/recipes";
import type { TrackedDish, TrackedOrder } from "@/modules/orders";
import type { OrderStatus, OrderType } from "@/modules/types";

type Scene = "oven" | "grill" | "fryer" | "counter";
const scenes: Scene[] = ["oven", "grill", "fryer", "counter"];
/** The restaurant's own station for the dish decides where it is shown cooking. */
const stations: Record<string, { scene: Scene; line: string }> = {
  oven: { scene: "oven", line: "In the oven" },
  grill: { scene: "grill", line: "On the grill" },
  fry: { scene: "fryer", line: "At the fryer" },
  broth: { scene: "counter", line: "Ladling the broth" },
  bar: { scene: "counter", line: "Pouring" },
};
const finishing = { scene: "counter" as Scene, line: "Finishing touches" };

/** How a dish can be drawn: put together ingredient by ingredient, or (with nothing to build from) shown as its photo. */
function recipe(dish: TrackedDish) {
  const r = recipeFor(dish);
  return { ...r, builds: (r.stacked || isPlate(r.kind)) && r.layers.length > 0 };
}
/** Each thing that happens to a dish: the bun or plate first, then every ingredient, then the lid. */
function stepsFor({ kind, layers, stacked }: ReturnType<typeof recipe>) {
  const first = kind === "burger" ? "Toasting the bun" : kind === "pizza" || kind === "sandwich" ? null : kind === "ramen" ? "Warming the bowl" : kind === "glass" ? "Chilling the glass" : kind === "bowl" ? "Setting the bowl" : "Setting the plate";
  const lid = kind === "burger" ? "Crowning it with the top bun" : kind === "sandwich" ? "Closing the sandwich" : null;
  return [
    ...(first ? [{ count: 0, line: first }] : []),
    ...layers.map((layer, i) => ({ count: i + 1, line: stepLabel(layer) })),
    ...(stacked && lid ? [{ count: layers.length + 1, line: lid }] : []),
  ];
}

function Dish({ dish, count, live = false }: { dish: TrackedDish; count?: number; live?: boolean }) {
  const { kind, layers, stacked, builds } = recipe(dish);
  if (builds) {
    const shown = count ?? layers.length + 1;
    return <DishArt art={kind} layers={layers.slice(0, shown)} animate={live} open={stacked && shown <= layers.length} label={dish.name} className="w-full" />;
  }
  if (dish.image) return <img src={dish.image} alt={dish.name} className="aspect-square w-full rounded-full border-4 border-white/80 object-cover shadow-2xl" />;
  return <DishArt art={dish.art ?? "plate"} label={dish.name} className="w-full" />;
}

/** A little burst where the ingredient lands: a ring and a few crumbs. */
const Landing = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center motion-reduce:hidden">
    <motion.span className="absolute h-32 w-32 rounded-full border-2 border-amber-200/60" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1.7, opacity: [0, 0.8, 0] }} transition={{ duration: 0.7, delay: 0.35, ease: "easeOut" }} />
    {Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2;
      return (
        <motion.span key={i} className="absolute h-1.5 w-1.5 rounded-full bg-amber-200" initial={{ opacity: 0 }}
          animate={{ x: Math.cos(angle) * (86 + (i % 3) * 18), y: Math.sin(angle) * (52 + (i % 4) * 9), opacity: [0, 1, 0], scale: [1, 0.3] }}
          transition={{ duration: 0.65, delay: 0.38, ease: "easeOut" }} />
      );
    })}
  </div>
);

/** The dish's ingredients, ticked off as they go on. */
function Ingredients({ layers, count, cooking }: { layers: string[]; count: number; cooking: boolean }) {
  return (
    <ul aria-label="Ingredients" className="flex flex-wrap justify-center gap-1.5 px-3 pt-3">
      {layers.map((layer, i) => {
        const done = cooking || i < count - 1;
        const now = !cooking && i === count - 1;
        return (
          <motion.li key={layer} animate={{ scale: now ? 1.08 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] capitalize transition-colors duration-300 ${now ? "border-accent bg-accent text-accent-ink" : done ? "border-white/25 bg-white/10" : "border-white/10 text-white/40"}`}>
            {done && <span aria-hidden>✓ </span>}{chipLabel(layer)}
          </motion.li>
        );
      })}
    </ul>
  );
}

function Backdrop({ scene }: { scene: Scene }) {
  return (
    <>
      <AnimatePresence initial={false}>
        <motion.img key={scene} src={`/layers/scenes/${scene}.webp`} alt="" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}
          className="kitchen-drift absolute inset-0 h-full w-full object-cover" />
      </AnimatePresence>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/10 to-black/80" />
      {(scene === "oven" || scene === "grill") && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="ember" style={{ left: `${(i * 37 + 11) % 96}%`, animationDelay: `${(i * 0.43) % 3}s`, animationDuration: `${2.4 + (i % 5) * 0.35}s` }} />
          ))}
        </div>
      )}
    </>
  );
}

const Steam = () => (
  <div aria-hidden className="pointer-events-none absolute inset-x-0 top-8 z-20 flex justify-center gap-8">
    {[0, 1, 2].map((i) => <span key={i} className="steam" style={{ animationDelay: `${i * 0.8}s` }} />)}
  </div>
);

/** Walks through each dish: build it up one ingredient at a time, cook it at its station, move on. */
function useCooking(dishes: TrackedDish[], active: boolean) {
  const still = useReducedMotion();
  const [state, set] = useState({ at: 0, step: 0, cooking: false, round: 0 });
  const dish = dishes[state.at % dishes.length];
  const r = recipe(dish);
  const steps = r.builds ? stepsFor(r) : [];
  const total = steps.length;
  const cooking = state.cooking || !r.builds;
  useEffect(() => {
    if (!active || still) return;
    const next = () => set((s) => {
      if (!cooking) return s.step < total - 1 ? { ...s, step: s.step + 1 } : { ...s, cooking: true };
      return { at: (s.at + 1) % dishes.length, step: 0, cooking: false, round: s.round + 1 };
    });
    const timer = setTimeout(next, cooking ? 4200 : state.step < total - 1 ? 1150 : 1700);
    return () => clearTimeout(timer);
  }, [active, still, cooking, total, dishes.length, state.step, state.round]);
  // A drink is poured and a salad is never grilled, whatever station the menu category names.
  const station = r.kind === "glass" ? stations.bar : r.kind === "bowl" || /tiramisu|cheesecake|mochi/i.test(dish.name) ? finishing : stations[dish.station ?? ""] ?? finishing;
  const step = steps[still ? total - 1 : Math.min(state.step, total - 1)];
  return {
    dish, round: state.round, index: state.at % dishes.length, cooking, station,
    layers: r.builds ? r.layers : [],
    count: cooking ? r.layers.length + 1 : step.count,
    line: cooking ? station.line : step.line,
  };
}

/** How far through the wait we are: the kitchen's own estimate if it gave one, otherwise the dishes' usual preparation time. */
function useEta(order: TrackedOrder) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 10_000); return () => clearInterval(t); }, []);
  const from = order.history.find((h) => h.status === "confirmed")?.at;
  const usual = Math.max(0, ...order.dishes.map((d) => d.prepMinutes ?? 0));
  const minutes = order.estimatedMinutes ?? usual;
  if (!from || !minutes || (order.status !== "confirmed" && order.status !== "preparing")) return null;
  const passed = (now - new Date(from).getTime()) / 60_000;
  return { done: Math.min(1, Math.max(0, passed / minutes)), left: Math.ceil(minutes - passed), usual: !order.estimatedMinutes };
}

function Ring({ done, left, usual }: { done: number; left: number; usual: boolean }) {
  return (
    <div className="flex items-center gap-2 rounded-full bg-black/55 py-1 pl-1 pr-3 text-xs font-semibold backdrop-blur-sm">
      <svg viewBox="0 0 36 36" className="h-7 w-7 -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15" fill="none" stroke="rgb(255 255 255 / .2)" strokeWidth="4" />
        <motion.circle cx="18" cy="18" r="15" fill="none" stroke="#ff9a3d" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: done }} transition={{ duration: 0.8 }} />
      </svg>
      {left <= 0 ? "Almost there" : usual ? `Usually ${left} min more` : `About ${left} min left`}
    </div>
  );
}

function Ticket({ order, accepted }: { order: TrackedOrder; accepted: boolean }) {
  return (
    <div className="ticket-swing relative w-56 bg-[#f7f2e7] px-4 pb-5 pt-4 font-mono text-xs text-[#26221c] shadow-2xl">
      <span aria-hidden className="absolute -top-2 left-1/2 h-4 w-10 -translate-x-1/2 rounded-sm bg-gradient-to-b from-zinc-200 to-zinc-500 shadow" />
      <p className="border-b border-dashed border-[#26221c]/40 pb-2 text-center font-bold uppercase tracking-widest">Order #{order.number}</p>
      <ul className="space-y-1 pt-2 text-left">
        {order.items.slice(0, 4).map((item, i) => <li key={i}>{item.quantity} × {item.name}</li>)}
        {order.items.length > 4 && <li>+ {order.items.length - 4} more</li>}
      </ul>
      {accepted && (
        <motion.p initial={{ scale: 2.4, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.3 }}
          className="mx-auto mt-3 w-max rounded border-2 border-[#1f7a43] px-3 py-1 text-sm font-bold uppercase tracking-widest text-[#1f7a43]">Accepted</motion.p>
      )}
    </div>
  );
}

/** Everything in the order, set down together at the pass. */
function Spread({ dishes }: { dishes: TrackedDish[] }) {
  const shown = dishes.slice(0, 4);
  const width = shown.length === 1 ? "w-56" : shown.length === 2 ? "w-36 sm:w-44" : "w-28 sm:w-32";
  return (
    <div className="flex max-w-md flex-wrap items-center justify-center gap-3">
      {shown.map((dish, i) => (
        <motion.div key={i} className={width} initial={{ opacity: 0, y: -50, scale: 1.2 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 150, damping: 17, delay: 0.25 + i * 0.22 }}>
          <Dish dish={dish} />
        </motion.div>
      ))}
    </div>
  );
}

const Bell = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="bell h-9 w-9 text-amber-300 drop-shadow-lg" fill="currentColor">
    <path d="M12 2a1.5 1.5 0 0 1 1.5 1.5v.7A6.5 6.5 0 0 1 18.5 10.5c0 4 1 5.4 2 6.5.5.6.1 1.5-.7 1.5H4.2c-.8 0-1.2-.9-.7-1.5 1-1.1 2-2.5 2-6.5a6.5 6.5 0 0 1 5-6.3v-.7A1.5 1.5 0 0 1 12 2Zm-2.5 18h5a2.5 2.5 0 0 1-5 0Z" />
  </svg>
);

const stageAt: Partial<Record<OrderStatus, number>> = { pending: 0, confirmed: 1, preparing: 2, ready: 3, served: 4, completed: 4 };
const stages = ["Sent", "Accepted", "Cooking", "Ready"];
const readyLine: Record<OrderType, string> = {
  dine_in: "On its way to your table.", takeaway: "Come and collect it while it is hot.", delivery: "Waiting to go out to you.",
};

export function OrderStage({ order }: { order: TrackedOrder }) {
  const { status, dishes } = order;
  const at = stageAt[status];
  // Fetch the backgrounds early, so a step change never flashes black.
  useEffect(() => { for (const s of scenes) new window.Image().src = `/layers/scenes/${s}.webp`; }, []);
  // Likewise each dish's ingredients, so none pops in late.
  useEffect(() => {
    for (const dish of dishes) {
      const { kind, layers } = recipe(dish);
      if (isPlate(kind)) for (const layer of layers) { const src = plateImage(kind, layer); if (src) new window.Image().src = src; }
    }
  }, [dishes]);
  if (at === undefined || !dishes.length) return null;
  return <Stage order={order} at={at} />;
}

function Stage({ order, at }: { order: TrackedOrder; at: number }) {
  const { status, dishes } = order;
  const preparing = status === "preparing";
  const cook = useCooking(dishes, preparing);
  const eta = useEta(order);
  const title = {
    pending: "Sent to the kitchen", confirmed: "Ticket accepted", preparing: cook.line, ready: "Your order is ready", served: "Enjoy your meal", completed: "Thank you",
  }[status as "pending"];
  const line = {
    pending: "Waiting for them to accept it.", confirmed: "You’re in the queue. Cooking starts soon.", preparing: cook.dish.name,
    ready: readyLine[order.type], served: "Tell us if anything is not right.", completed: "See you again.",
  }[status as "pending"];
  const scene: Scene = preparing && cook.cooking ? cook.station.scene : "counter";

  return (
    <section aria-label="Order progress picture" className="relative mt-6 overflow-hidden rounded-card border border-line bg-[#14100d] text-white shadow-xl">
      <div className="relative h-[25rem] overflow-hidden">
        <Backdrop scene={scene} />
        {(status === "ready" || (preparing && cook.cooking)) && <Steam />}

        <div className="absolute inset-x-3 top-3 z-30 flex items-start justify-between gap-2">
          {preparing && dishes.length > 1
            ? <p className="rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">Dish {cook.index + 1} of {dishes.length}</p>
            : status === "ready" ? <Bell /> : <span />}
          {eta && <Ring {...eta} />}
        </div>

        <div className="absolute inset-x-0 bottom-20 top-10 z-10 flex items-center justify-center px-4">
          <AnimatePresence mode="wait">
            {status === "pending" || status === "confirmed" ? (
              <motion.div key={status} initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }}>
                <Ticket order={order} accepted={status === "confirmed"} />
              </motion.div>
            ) : preparing ? (
              <motion.div key={`dish-${cook.round}`} className="relative w-60" initial={{ opacity: 0, x: -90 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 90 }} transition={{ duration: 0.45, ease: [0.3, 0.7, 0.25, 1] }}>
                {/* Sliding into the heat: the dish settles back a little and takes on the fire's glow. */}
                <motion.div animate={cook.cooking ? { scale: 0.88, y: 18 } : { scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 70, damping: 16 }}
                  className={`drop-shadow-[0_18px_16px_rgba(0,0,0,0.65)] ${cook.cooking && cook.station.scene !== "counter" ? "sizzle" : ""}`}>
                  <Dish dish={cook.dish} count={cook.count} live />
                </motion.div>
                {!cook.cooking && cook.count > 0 && <Landing key={cook.count} />}
              </motion.div>
            ) : (
              <motion.div key="spread" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="drop-shadow-[0_18px_16px_rgba(0,0,0,0.6)]">
                <Spread dishes={dishes} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-30 px-4 pb-3 text-center">
          <AnimatePresence mode="wait">
            <motion.div key={`${title}-${line}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              <p className="h-display text-2xl first-letter:uppercase">{title}</p>
              <p className="text-sm text-white/75">{line}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {preparing && cook.layers.length > 0 && <Ingredients key={cook.round} layers={cook.layers} count={cook.count} cooking={cook.cooking} />}

      <ol aria-hidden className="grid grid-cols-4 gap-1.5 px-3 pt-3">
        {stages.map((name, i) => (
          <li key={name} className="text-center text-[11px]">
            <span className="block h-1 overflow-hidden rounded-full bg-white/15">
              <motion.span className={`block h-full rounded-full bg-accent ${i === at && i < 3 ? "animate-pulse" : ""}`} initial={{ width: 0 }} animate={{ width: i <= at ? "100%" : "0%" }} transition={{ duration: 0.6, delay: i * 0.08 }} />
            </span>
            <span className={`mt-1 block ${i <= at ? "font-semibold" : "text-white/50"}`}>{name}</span>
          </li>
        ))}
      </ol>
      <p className="px-3 pb-2 pt-1.5 text-center text-[10px] text-white/45">An illustration of the steps, not a live camera.</p>
    </section>
  );
}
