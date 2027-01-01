"use client";
/** Dishes seen from above, built from photo layers (public/layers).
 *  Only transforms, opacity and clip-path animate, so the browser can run them without redrawing the photos. */
/* eslint-disable @next/next/no-img-element */
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import pieceMap from "./pieces.json";
import { spots, tableBase } from "./table";

type TableKind = keyof typeof tableBase;
export type PlateKind = "pizza" | "ramen" | "taco" | "wings" | "fries" | "greens" | TableKind;

/** `x`,`y` are the centre and `w` the width in % of the square box. `scale` and `turn` may change without reloading. */
interface Layer { key: string; src: string; x: number; y: number; w: number; scale?: number; turn?: number; enter: "base" | "spread" | "drop"; scatter?: Scatter }
interface Scatter { ratio: number; pieces: number[][] }

const PIZZA = ["base", "base-cheese", "tomato", "cream", "pesto", "mozzarella", "scamorza", "gorgonzola", "pepperoni", "mushroom", "olive", "onion", "pepper", "basil", "prosciutto", "chilli"];
const RAMEN = ["bowl", "tonkotsu", "miso", "shoyu", "shio", "noodle-ramen", "noodle-udon", "chashu", "egg", "mushroom", "scallion", "nori", "naruto", "ginger", "mince", "pak-choi"];
/** Each ingredient always lies the same way, so adding or removing one never turns the others. */
const lie: Record<string, number> = {
  mozzarella: 0, scamorza: 47, gorgonzola: 94, pepperoni: 20, mushroom: 75, olive: 130, onion: 185, pepper: 240, basil: 295, prosciutto: 330, chilli: 160,
};
/** Fixed places, so ramen toppings look arranged rather than scattered: centre x, centre y, width, turn. */
const bowlSpots: Record<string, [number, number, number, number]> = {
  nori: [70, 31, 28, 28], chashu: [34, 40, 34, -8], naruto: [53, 29, 21, 0], egg: [65, 61, 30, 6],
  mushroom: [36, 66, 27, -14], ginger: [51, 70, 19, 0], scallion: [54, 47, 24, 0],
  mince: [36, 38, 33, 0], "pak-choi": [37, 63, 33, -18],
};

/** The newer dishes. Their layers name a photo in public/layers/more directly, e.g. "top:cucumber". */
const MORE: Record<"taco" | "wings" | "fries" | "greens", { base: string; main: number; top: number; files: string[]; typical: string[] }> = {
  taco: { base: "plate", main: 62, top: 60, typical: ["base:tortilla-corn", "main:mince", "top:shred-lettuce", "top:salsa"],
    files: ["plate", "tortilla-corn", "tortilla-flour", "mince", "diced-chicken", "chickpea", "shred-lettuce", "shred-cheese", "salsa", "guacamole", "coriander", "drizzle-cheese", "dip-garlic"] },
  wings: { base: "plate", main: 66, top: 0, typical: ["main:wings-buffalo", "side:veg-sticks", "side:dip-ranch"],
    files: ["plate", "wings-plain", "wings-buffalo", "wings-bbq", "wings-honey", "veg-sticks", "dip-ranch", "dip-cheese", "dip-ketchup"] },
  fries: { base: "plate", main: 74, top: 60, typical: ["main:fries-classic", "side:dip-ketchup"],
    files: ["plate", "fries-classic", "fries-spiced", "fries-sweet", "drizzle-cheese", "bacon-bits", "diced-chicken", "coriander", "dip-ketchup", "dip-garlic", "dip-ranch"] },
  greens: { base: "salad-bowl", main: 76, top: 62, typical: ["main:leaves", "top:cucumber", "top:cherry-tomato", "top:feta"],
    files: ["salad-bowl", "leaves", "romaine", "rocket", "chicken-fan", "chickpea", "cucumber", "cherry-tomato", "avocado", "feta", "crouton", "bacon-bits", "drizzle-balsamic", "dip-ranch", "dip-garlic"] },
};
/** Toppings whose photo would otherwise hide everything under it. */
const shrink: Record<string, number> = { guacamole: 0.55, feta: 0.72, coriander: 0.65 };
/** Where side dishes sit on the rim: centre x, centre y, width. */
const sideSpots: Record<string, [number, number, number]> = {
  "veg-sticks": [50, 82, 34], "dip-ranch": [19, 76, 25], "dip-cheese": [81, 24, 25], "dip-ketchup": [19, 24, 25], "dip-garlic": [81, 76, 25],
};
const isTable = (kind: string): kind is TableKind => Object.hasOwn(tableBase, kind);
export const isPlate = (kind: string): kind is PlateKind => kind === "pizza" || kind === "ramen" || Object.hasOwn(MORE, kind) || isTable(kind);
/** A grid of tiles, so a sprinkle lands bit by bit. */
const grains: Scatter = { ratio: 1, pieces: Array.from({ length: 36 }, (_, i) => [(i % 6) / 6, Math.floor(i / 6) / 6, 1 / 6, 1 / 6]) };

/** The photo for a layer such as "sauce:tomato" or "top:egg", or nothing if there is none. */
export function plateImage(kind: PlateKind, layer: string): string | undefined {
  const [group, name] = layer.split(":");
  if (isTable(kind)) return spots[name] ? `/layers/more/${spots[name].file ?? name}.webp` : undefined;
  if (kind !== "pizza" && kind !== "ramen") return MORE[kind].files.includes(name) ? `/layers/more/${name}.webp` : undefined;
  const file = group === "crust" ? (name === "cheese" ? "base-cheese" : "base") : group === "noodle" ? `noodle-${name}` : name;
  return (kind === "pizza" ? PIZZA : RAMEN).includes(file) ? `/layers/${kind}/${file}.webp` : undefined;
}

function stack(kind: PlateKind, layers: string[]): Layer[] {
  const pick = (prefix: string) => [...new Set(layers.filter((l) => l.startsWith(`${prefix}:`)).map((l) => l.slice(prefix.length + 1)))];
  const make = (key: string, layer: string, place: Omit<Layer, "key" | "src">): Layer[] => {
    const src = plateImage(kind, layer);
    return src ? [{ key, src, ...place }] : [];
  };
  const middle = { x: 50, y: 50 };
  if (kind === "pizza") {
    const crust = pick("crust")[0] ?? "classic";
    // How far into the rim everything reaches. Applied as a scale, so changing crust glides instead of jumping.
    const reach = crust === "thin" ? 1.08 : crust === "cheese" ? 0.95 : 1;
    const scattered = (group: "cheese" | "top", w: number) => pick(group).flatMap((n) =>
      make(`${group}-${n}`, `${group}:${n}`, { ...middle, w: n === "basil" ? w * 0.78 : w, scale: reach, turn: lie[n] ?? 0, enter: "drop", scatter: (pieceMap as Record<string, Scatter>)[n] }));
    return [
      ...make(`crust-${crust}`, `crust:${crust}`, { ...middle, w: 96, enter: "base" }),
      ...pick("sauce").flatMap((n) => make(`sauce-${n}`, `sauce:${n}`, { ...middle, w: 74, scale: reach, enter: "spread" })),
      ...scattered("cheese", 71),
      ...scattered("top", 70),
    ];
  }
  if (isTable(kind)) {
    return [
      { key: "plate", src: `/layers/more/${tableBase[kind]}.webp`, ...middle, w: kind === "glass" ? 84 : 98, enter: "base" },
      ...layers.flatMap((layer) => {
        const spot = spots[layer.slice(layer.indexOf(":") + 1)];
        if (!spot) return [];
        return [{ x: spot.x ?? 50, y: spot.y ?? 50 }, ...(spot.also ?? [])].flatMap((at, i) =>
          make(`${layer}-${i}`, layer, { ...at, w: spot.w, enter: spot.enter ?? "drop", scatter: spot.sprinkle ? grains : undefined }));
      }),
    ];
  }
  if (kind !== "ramen") {
    const dish = MORE[kind];
    const base = pick("base")[0];
    const pieces = pieceMap as Record<string, Scatter>;
    return [
      ...make(`plate`, `base:${dish.base}`, { ...middle, w: 98, enter: "base" }),
      ...(base ? make(`base-${base}`, `base:${base}`, { ...middle, w: 84, enter: "base" }) : []),
      ...pick("main").flatMap((n) => make(`main-${n}`, `main:${n}`, { ...middle, w: dish.main, enter: "drop" })),
      ...pick("top").flatMap((n) => n.startsWith("drizzle")
        ? make(`top-${n}`, `top:${n}`, { ...middle, w: dish.top, enter: "spread" })
        : make(`top-${n}`, `top:${n}`, { ...middle, w: dish.top * (shrink[n] ?? 1), turn: lie[n] ?? 0, enter: "drop", scatter: pieces[n] })),
      // Protein sits on top of the salad, where the guest can see it.
      ...pick("protein").flatMap((n) => make(`protein-${n}`, `protein:${n}`, { x: 55, y: 55, w: 40, turn: -12, enter: "drop" })),
      ...pick("side").flatMap((n) => {
        const spot = sideSpots[n];
        return spot ? make(`side-${n}`, `side:${n}`, { x: spot[0], y: spot[1], w: spot[2], enter: "drop" }) : [];
      }),
    ];
  }
  const broth = pick("broth")[0];
  return [
    { key: `bowl-${broth ?? "empty"}`, src: `/layers/ramen/${broth && RAMEN.includes(broth) ? broth : "bowl"}.webp`, ...middle, w: 98, enter: "base" },
    ...pick("noodle").flatMap((n) => make(`noodle-${n}`, `noodle:${n}`, { x: 50, y: 52, w: 60, enter: "spread" })),
    ...pick("top").flatMap((n) => {
      const spot = bowlSpots[n];
      return spot ? make(`top-${n}`, `top:${n}`, { x: spot[0], y: spot[1], w: spot[2], turn: spot[3], enter: "drop" }) : [];
    }),
  ];
}

/** A topping as separate pieces, each cut from the one photo, falling one after another. */
function Pieces({ src, scatter, turn, animate }: { src: string; scatter: Scatter; turn: number; animate: boolean }) {
  // Pieces should fall from the top of the screen even though their layer is turned.
  const angle = (turn * Math.PI) / 180;
  const fallX = -Math.sin(angle) * 34;
  const fallY = -Math.cos(angle) * 34;
  const n = scatter.pieces.length;
  const pct = (v: number) => `${Math.round(v * 10000) / 100}%`;
  return scatter.pieces.map(([x, y, w, h], i) => {
    // Stepping through the list in big strides scatters the landing order around the pizza.
    const order = (i * 7 + 3) % n;
    const spin = ((i * 67) % 90) - 45;
    return (
      <span key={i} className={`absolute block bg-no-repeat ${animate ? "piece-fall" : ""}`}
        style={{
          left: pct(x), top: pct(y), width: pct(w), height: pct(h),
          backgroundImage: `url(${src})`, backgroundSize: `${pct(1 / w)} ${pct(1 / h)}`,
          backgroundPosition: `${w < 1 ? pct(x / (1 - w)) : "0%"} ${h < 1 ? pct(y / (1 - h)) : "0%"}`,
          animationDelay: `${Math.round((order / n) * Math.min(520, n * 45))}ms`,
          "--fall-x": `${fallX.toFixed(2)}cqw`, "--fall-y": `${fallY.toFixed(2)}cqw`, "--spin": `${spin}deg`,
        } as React.CSSProperties} />
    );
  });
}

const from = {
  base: { opacity: 0, scale: 0.9, turn: -25 },
  spread: { opacity: 1, scale: 1, turn: -90 }, // the sauce itself is revealed from the centre by CSS
  drop: { opacity: 0, scale: 1.25, turn: -30 },
};

export function Plate({ kind, layers, animate, className, label }: { kind: PlateKind; layers: string[]; animate: boolean; className?: string; label?: string }) {
  // Fetch and decode every layer up front, so nothing stutters the first time it appears.
  useEffect(() => {
    // The small plates share one long list of photos; the order tracker fetches just the ones its dishes use.
    if (!animate || isTable(kind)) return;
    const own = kind === "pizza" ? PIZZA : kind === "ramen" ? RAMEN : MORE[kind].files;
    for (const file of own) {
      const image = new window.Image();
      image.src = `/layers/${kind === "pizza" || kind === "ramen" ? kind : "more"}/${file}.webp`;
      image.decode().catch(() => {});
    }
  }, [animate, kind]);
  return (
    <div role="img" aria-label={label || kind} className={`relative aspect-square [container-type:inline-size] ${className ?? ""}`}>
      <div aria-hidden className="absolute inset-[7%] translate-y-[5%] rounded-full bg-black/35 blur-xl" />
      <AnimatePresence initial={false}>
        {stack(kind, layers.length || animate || kind === "pizza" || kind === "ramen" || isTable(kind) ? layers : MORE[kind].typical).map((p, i) => {
          const turn = p.turn ?? 0;
          const scale = p.scale ?? 1;
          const falls = p.scatter !== undefined;
          const start = from[p.enter];
          return (
            <motion.div key={p.key} data-part={p.key} className="absolute"
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, aspectRatio: p.scatter?.ratio, zIndex: i + 1, willChange: "transform" }}
              // Scattered toppings animate piece by piece, so their layer itself appears already in place.
              initial={animate && !falls ? { x: "-50%", y: "-50%", scale: start.scale * scale, rotate: turn + start.turn, opacity: start.opacity } : { x: "-50%", y: "-50%", scale, rotate: turn, opacity: 1 }}
              animate={{ x: "-50%", y: "-50%", scale, rotate: turn, opacity: 1 }}
              // A replaced base stays underneath until the new one has faded in, so the plate never flashes empty.
              exit={p.enter === "base" ? { x: "-50%", y: "-50%", opacity: 0, transition: { duration: 0.3, delay: 0.35 } } : { x: "-50%", y: "-50%", scale: scale * 0.88, opacity: 0, transition: { duration: 0.28, ease: "easeIn" } }}
              transition={{ type: "spring", stiffness: 90, damping: 18, opacity: { duration: 0.35, ease: "easeOut" } }}>
              {p.scatter
                ? <Pieces src={p.src} scatter={p.scatter} turn={turn} animate={animate} />
                : <img src={p.src} alt="" draggable={false} className={`block h-auto w-full ${animate && p.enter === "spread" ? "sauce-spread" : ""}`} />}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
