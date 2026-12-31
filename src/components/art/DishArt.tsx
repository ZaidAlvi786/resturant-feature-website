"use client";
/** Top-down dish renderings (photo cut-outs over drawn bases), composed from layers so the same renderer drives static cards and the live builder.
 *  Art string: "<kind>|<layer>|<layer>..." e.g. "pizza|sauce:tomato|top:basil". */
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, type JSX } from "react";
import { burgerFit, burgerImage, burgerParts, type BurgerPart } from "./burger";
import { Cut, cutouts, type CutoutName } from "./photo";
import { isPlate, Plate, plateImage } from "./Plate";

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
/** Server and browser trig can differ in the last digits, so round everything that reaches the markup. */
const n2 = (v: number) => Math.round(v * 100) / 100;
/** Evenly spread, slightly jittered points inside a circle. */
function scatter(seed: string, count: number, radius: number) {
  const r = rng(seed);
  const turn = r() * 6.28;
  return Array.from({ length: count }, (_, i) => {
    const d = radius * Math.sqrt((i + 0.5) / count) + (r() - 0.5) * 8;
    const a = turn + i * 2.39996 + (r() - 0.5) * 0.5;
    return { x: n2(100 + d * Math.cos(a)), y: n2(100 + d * Math.sin(a)), rot: n2(r() * 360), s: n2(0.85 + r() * 0.3) };
  });
}
/** Slightly irregular circle, so sauce and broth don't look computer drawn. */
function blob(seed: string, radius: number, wobble: number, cx = 100, cy = 100) {
  const r = rng(seed);
  const pts = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const d = radius + (r() - 0.5) * wobble;
    return [n2(cx + d * Math.cos(a)), n2(cy + d * Math.sin(a))];
  });
  const mid = (i: number) => [n2((pts[i % 18][0] + pts[(i + 1) % 18][0]) / 2), n2((pts[i % 18][1] + pts[(i + 1) % 18][1]) / 2)];
  return `M${mid(17)} ${pts.map((p, i) => `Q${p} ${mid(i)}`).join(" ")}Z`;
}

type Piece = (i: number) => JSX.Element;
const Photo = ({ name, i, size }: { name: CutoutName; i: number; size: number }) => <Cut piece={cutouts[name][i % cutouts[name].length]} size={size} />;
const toppings: Record<string, { n: number; piece: Piece }> = {
  pepperoni: { n: 11, piece: (i) => <Photo name="pepperoni" i={i} size={23} /> },
  mushroom: { n: 9, piece: (i) => <Photo name="mushroom" i={i} size={25} /> },
  olive: { n: 12, piece: (i) => <Photo name="olive" i={i} size={12} /> },
  onion: { n: 9, piece: (i) => <Photo name="onion" i={i} size={22} /> },
  pepper: { n: 9, piece: (i) => <Photo name="pepper" i={i} size={18} /> },
  basil: { n: 6, piece: (i) => <Photo name="basil" i={i} size={26} /> },
  prosciutto: { n: 7, piece: (i) => <Photo name="prosciutto" i={i} size={27} /> },
  chilli: { n: 22, piece: (i) => <rect width="3" height="2" rx="1" fill={i % 3 ? "#d8331c" : "#f0a13a"} /> },
  tomato: { n: 7, piece: () => <g><circle r="10" fill="#d93b2b" /><circle r="7" fill="#ea6a4e" /><circle cx="-2" r="1.3" fill="#f7d58a" /><circle cx="3" cy="2" r="1.3" fill="#f7d58a" /><circle cx="1" cy="-3" r="1.3" fill="#f7d58a" /></g> },
  burrata: { n: 1, piece: () => <g><circle r="25" fill="#f4efe2" /><path d="M-15-6Q0-24 15-6" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" /><circle r="3" cy="-2" fill="#e3dac2" /></g> },
  cucumber: { n: 12, piece: () => <g><circle r="11" fill="#4d7c38" /><circle r="9" fill="#cfe3a6" /><circle r="3.5" fill="#e6f0c8" /></g> },
  scallion: { n: 18, piece: (i) => <Photo name="scallion" i={i} size={13} /> },
};

function Drop({ animate, delay, x, y, children }: { animate: boolean; delay: number; x: number; y: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g
        initial={animate ? { opacity: 0, y: -46, scale: 1.7 } : false}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 19, delay }}
      >
        {children}
      </motion.g>
    </g>
  );
}

/** Buns plus the chosen fillings. A new filling drops in from above and the stack shifts to make room.
 *  `open` leaves the top bun off; its space stays reserved so nothing jumps when it lands.
 *  Only transforms and opacity animate, so the browser can move the photos without redrawing them. */
function Burger({ fillings, animate, open, className, label }: { fillings: string[]; animate: boolean; open: boolean; className?: string; label?: string }) {
  // Fetch every layer up front, so the first tap on a filling doesn't wait for its photo.
  useEffect(() => {
    if (animate) for (const part of burgerParts) new window.Image().src = burgerImage(part);
  }, [animate]);
  const { scale, bottom, layers } = burgerFit(fillings);
  const spring = { type: "spring", stiffness: 170, damping: 21, mass: 0.9, opacity: { duration: 0.2, ease: "easeOut" } } as const;
  const at = (start: number, size: number) => `${Math.round(((start - size / 2) / size) * 10000) / 100}%`;
  return (
    <div role="img" aria-label={label || "Burger"} className={`relative aspect-square ${className ?? ""}`}>
      <motion.div aria-hidden className="absolute left-[10%] top-0 h-[8%] w-4/5 rounded-[50%] bg-black/40 blur-md"
        initial={false} animate={{ y: at(bottom, 8) }} transition={spring} />
      <motion.div className="absolute inset-0" initial={false} animate={{ scale }} transition={spring}>
        <AnimatePresence initial={false}>
          {layers.filter((p) => !open || !p.lid).map((p, i) => {
            const x = at(50, p.w);
            const y = at(p.y, p.h);
            return (
              <motion.img key={p.name} data-part={p.name} src={burgerImage(p.name)} alt="" draggable={false} className="absolute left-0 top-0"
                style={{ width: `${p.w}%`, height: `${p.h}%`, maxWidth: "none", zIndex: i + 1, willChange: "transform" }}
                initial={animate ? { x, y: at(p.y - 55, p.h), opacity: 0 } : false}
                animate={{ x, y, opacity: 1 }}
                exit={{ x: p.lid ? x : at(95, p.w), y: p.lid ? at(p.y - 45, p.h) : y, opacity: 0, transition: { duration: 0.28, ease: "easeIn" } }}
                transition={spring} />
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function DishArt({ art, layers, animate = false, open = false, className, label }: {
  art: string; layers?: string[]; animate?: boolean; open?: boolean; className?: string; label?: string;
}) {
  const [kind, ...own] = art.split("|");
  const all = [...own, ...(layers ?? [])];
  const pick = (prefix: string) => all.filter((l) => l.startsWith(`${prefix}:`)).map((l) => l.slice(prefix.length + 1));
  if (isPlate(kind)) return <Plate kind={kind} layers={all} animate={animate} className={className} label={label} />;
  const tint = own.find((l) => l.startsWith("#"));
  const tops = [...new Set(pick("top"))];
  if (kind === "burger" || kind === "sandwich") {
    const added = pick("add");
    // A menu card has nothing chosen yet, so show a typical one rather than an empty bun.
    const typical = kind === "burger" ? ["lettuce", "tomato", "patty", "cheese"] : ["white", "lettuce", "tomato", "ham", "cheese"];
    const fillings = added.length || animate ? added : typical;
    return <Burger fillings={kind === "sandwich" ? ["bread", ...fillings] : fillings} animate={animate} open={open} className={className} label={label || kind} />;
  }

  const scattered = (names: string[], radius: number) =>
    names.map((name) => {
      const t = toppings[name];
      if (!t) return null;
      return (
        <motion.g key={name} exit={{ opacity: 0 }}>
          {scatter(name, t.n, t.n === 1 ? 0 : radius).map((p, i) => (
            <Drop key={i} animate={animate} delay={i * 0.028} x={p.x} y={p.y}>
              <g style={{ filter: "drop-shadow(0 1px 1px rgb(0 0 0 / .4))" }} transform={`rotate(${p.rot}) scale(${p.s})`}>{t.piece(i)}</g>
            </Drop>
          ))}
        </motion.g>
      );
    });

  let content: JSX.Element;
  if (kind === "gyoza") {
    content = (
      <>
        <circle cx="100" cy="100" r="88" fill="#2b2f3a" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${52 + i * 23} ${108 - (i % 2) * 8}) rotate(${-24 + i * 7})`}>
            <path d="M-13 18C-24-12-6-42 13-34C20-10 16 14-13 18Z" fill="#f0ddb4" />
            <path d="M-9 14C-12-4-4-22 8-28C10-8 6 8-9 14Z" fill="#cf8c3f" opacity=".75" />
            <path d="M-13-4l7 3M-11-16l8 3M-4-27l7 5" stroke="#c9a873" strokeWidth="1.5" />
          </g>
        ))}
        <circle cx="146" cy="56" r="17" fill="#14161d" /><circle cx="146" cy="56" r="13" fill="#3a1d10" />
      </>
    );
  } else if (kind === "bread") {
    content = (
      <>
        <circle cx="100" cy="100" r="88" fill="#ded3bf" />
        {scatter("knots", 6, 54).map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}>
            <path d={blob("knot" + i, 24, 7, 0, 0)} fill="#d99a50" />
            <path d="M-16 0C-8-18 14-12 8 2S-10 12-6-2" stroke="#f2c57e" strokeWidth="7" fill="none" strokeLinecap="round" />
            <circle cx="6" cy="8" r="1.6" fill="#4f8a3a" /><circle cx="-9" cy="-7" r="1.6" fill="#4f8a3a" />
          </g>
        ))}
      </>
    );
  } else if (kind === "salad") {
    content = (
      <>
        <circle cx="100" cy="100" r="90" fill="#e9e4da" /><circle cx="100" cy="100" r="74" fill="#d8d1c3" />
        {scatter("leaves", 26, 58).map((p, i) => <path key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} d="M0-17C13-10 11 11 0 17C-11 9-13-11 0-17Z" fill={["#5f8f3d", "#7dab4c", "#3f6e31"][i % 3]} />)}
        {scattered(tops, 46)}
      </>
    );
  } else if (kind === "dessert") {
    content = (
      <>
        <circle cx="100" cy="100" r="88" fill="#e9e4da" />
        <g transform="rotate(-16 100 100)">
          <rect x="62" y="62" width="76" height="76" rx="5" fill={tint ?? "#f0dcb4"} />
          {tint ? <path d="M62 124H138V133Q138 138 133 138H67Q62 138 62 133Z" fill="#2f2a2a" /> : <><rect x="62" y="62" width="76" height="76" rx="5" fill="#6d432a" /><path d="M70 72h60M70 86h60M70 100h60M70 114h60M70 128h60" stroke="#8a5a39" strokeWidth="4" strokeDasharray="3 5" /></>}
        </g>
        <path d="M140 150c12-2 22-12 22-12" stroke="#b9b2a4" strokeWidth="5" strokeLinecap="round" />
      </>
    );
  } else if (kind === "drink") {
    content = (
      <>
        <circle cx="100" cy="100" r="72" fill="#cfd8dc" opacity=".5" /><circle cx="100" cy="100" r="64" fill={tint ?? "#e9c94a"} />
        {[[76, 84, 12], [112, 116, -20], [112, 76, 34]].map(([x, y, r], i) => <rect key={i} x={x - 16} y={y - 16} width="32" height="32" rx="8" transform={`rotate(${r} ${x} ${y})`} fill="#fff" opacity=".35" stroke="#fff" strokeWidth="2" />)}
        <g transform="translate(142 62)"><circle r="23" fill={tint ?? "#e9c94a"} /><circle r="19" fill="#fff6cf" />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d="M0 0L-6-15Q0-19 6-15Z" transform={`rotate(${i * 45})`} fill={tint ?? "#e9c94a"} />)}</g>
      </>
    );
  } else {
    content = <><circle cx="100" cy="100" r="88" fill="#e9e4da" /><circle cx="100" cy="100" r="62" fill="#d8d1c3" /></>;
  }

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={label ?? `Illustration of ${kind}`}>
      <ellipse cx="102" cy="108" rx="88" ry="88" fill="#000" opacity=".18" style={{ filter: "blur(6px)" }} />
      {content}
    </svg>
  );
}

/** Option thumbnail. */
export function LayerSwatch({ kind, layer, className }: { kind: string; layer: string; className?: string }) {
  if ((kind === "burger" || kind === "sandwich") && layer.startsWith("add:")) {
    const name = layer.slice(4);
    const part = (name === "white" || name === "brown" ? `${name}-base` : name) as BurgerPart;
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={burgerImage(part)} alt="" className={`object-contain ${className ?? ""}`} />;
  }
  const photo = isPlate(kind) ? plateImage(kind, layer) : undefined;
  // eslint-disable-next-line @next/next/no-img-element
  if (photo) return <img src={photo} alt="" className={`object-contain ${className ?? ""}`} />;
  return <DishArt art={kind} layers={[layer]} className={className} label="" />;
}

/** Bundled photos go through the image optimiser. Uploads are served per restaurant by our own API, which the optimiser can't reach. */
export function Photograph({ src, alt, ...props }: Omit<React.ComponentProps<typeof Image>, "width" | "height" | "src"> & { src: string }) {
  return <Image src={src} alt={alt} width={1000} height={1000} unoptimized={!src.startsWith("/demo/")} {...props} />;
}

/** Fades a photo in if it is still loading when it appears. Already-loaded ones (and no-script visitors) just show. */
function fadeIn(el: HTMLImageElement | null) {
  if (!el || el.complete) return;
  el.style.opacity = "0";
  el.onload = el.onerror = () => { el.style.opacity = ""; };
}

/** `sizes` tells the browser how wide the photo is shown, so it downloads no more than that. */
export function DishImage({ item, className, sizes = "(min-width: 1024px) 280px, 50vw" }: { item: { art: string; images: string[]; name: string }; className?: string; sizes?: string }) {
  if (item.images[0])
    return <Photograph ref={fadeIn} src={item.images[0]} alt={item.name} sizes={sizes} className={`photo aspect-square rounded-card object-cover ${className ?? ""}`} />;
  return <DishArt art={item.art} label={item.name} className={className} />;
}
