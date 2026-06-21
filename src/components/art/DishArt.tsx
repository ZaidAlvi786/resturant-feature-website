"use client";
/** Top-down dish renderings (photo cut-outs over drawn bases), composed from layers so the same renderer drives static cards and the live builder.
 *  Art string: "<kind>|<layer>|<layer>..." e.g. "pizza|sauce:tomato|top:basil". */
import { AnimatePresence, motion } from "framer-motion";
import type { JSX } from "react";
import { Bowl, Cut, CrustRing, Lighting, Patch, Surface, cutouts, type CutoutName } from "./photo";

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

/** Fixed positions so ramen toppings are arranged, not scattered. */
const bowlSpots: Record<string, [number, number, JSX.Element]> = {
  chashu: [70, 86, <g key="g">{[[-9, -8, -20], [10, 9, 8]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}><Photo name="chashu" i={0} size={54} /></g>)}</g>],
  egg: [128, 122, <g key="g">{[[-18, 0, -12], [18, 2, 10]].map(([x, y, r], i) => <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}><Photo name="egg" i={i} size={39} /></g>)}</g>],
  mushroom: [74, 128, <g key="g">{[[-12, -6, -30], [11, 0, 40], [-2, 13, 10]].map(([x, y, r], i) => <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}><Photo name="mushroom" i={i} size={26} /></g>)}</g>],
  nori: [140, 70, <g key="g" transform="rotate(24)"><Photo name="nori" i={0} size={46} /></g>],
  naruto: [110, 64, <g key="g"><path d={blob("naruto", 13, 3, 0, 0)} fill="#fbf7ef" /><path d="M0 0C4-4 9 2 3 6S-9 3-6-4S6-10 8-3" stroke="#e2607c" strokeWidth="2.4" fill="none" /></g>],
  ginger: [104, 132, <g key="g">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${i * 4 - 10} ${(i % 3) * 3}q3-9 8 1`} stroke="#d9425f" strokeWidth="3" strokeLinecap="round" fill="none" />)}</g>],
};

type SurfacePhoto = { file: string; box: [number, number, number]; filter?: string };
const sauces: Record<string, SurfacePhoto> = {
  tomato: { file: "tomato-sauce", box: [40, 580, 420], filter: "brightness(.86) saturate(.95)" },
  cream: { file: "cream-sauce", box: [150, 150, 700], filter: "sepia(.22) brightness(1.18)" },
  pesto: { file: "pesto", box: [450, 430, 260], filter: "brightness(1.1)" },
};
/** One photographed broth, tinted per flavour. */
const brothBase: SurfacePhoto = { file: "udon", box: [520, 200, 160] };
const brothTint: Record<string, string> = {
  tonkotsu: "sepia(.55) saturate(1.25) brightness(1.08)",
  miso: "saturate(1.5) hue-rotate(-12deg) brightness(.78)",
  shoyu: "saturate(1.3) hue-rotate(-8deg) brightness(.55)",
  shio: "sepia(.35) saturate(1.35) brightness(1.08) hue-rotate(6deg)",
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

export function DishArt({ art, layers, animate = false, className, label }: {
  art: string; layers?: string[]; animate?: boolean; className?: string; label?: string;
}) {
  const [kind, ...own] = art.split("|");
  const all = [...own, ...(layers ?? [])];
  const pick = (prefix: string) => all.filter((l) => l.startsWith(`${prefix}:`)).map((l) => l.slice(prefix.length + 1));
  const tint = own.find((l) => l.startsWith("#"));
  const tops = [...new Set(pick("top"))];
  const fade = { initial: animate ? { opacity: 0, scale: 0.6 } : false, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0 }, transition: { duration: 0.5 } } as const;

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
  if (kind === "pizza") {
    const crust = pick("crust")[0] ?? "classic";
    const sauce = pick("sauce")[0];
    const inner = crust === "thin" ? 81 : 77;
    const cheeses = pick("cheese");
    content = (
      <>
        <Surface d={blob("dough", inner + 5, 3)} r={inner + 7} file="dough" box={[210, 300, 560]} filter="sepia(.45) saturate(1.5) brightness(1.04)" />
        <CrustRing outer={90} inner={inner} />
        {crust === "cheese" && <circle cx="100" cy="100" r={inner + 5} fill="none" stroke="#ffd45c" strokeWidth="5" strokeDasharray="17 4" opacity=".75" />}
        <AnimatePresence>
          {sauce && (
            <motion.g key={sauce} {...fade}>
              {sauces[sauce] && <Surface d={blob("sauce", inner + 1, 3)} r={inner + 2} {...sauces[sauce]} />}
            </motion.g>
          )}
          {cheeses.map((c) => (
            <motion.g key={c} {...fade}>
              {scatter(c, c === "mozzarella" ? 14 : 8, inner - 20).map((p, i) => (
                <g key={i}>
                  <g style={{ filter: c === "scamorza" ? "sepia(.55) saturate(1.7)" : c === "gorgonzola" ? "saturate(.35) brightness(1.06)" : undefined }}>
                    <Patch file="basil-cheese" box={i % 2 ? [190, 545, 105] : [395, 195, 80]} cx={p.x} cy={p.y} r={n2((c === "mozzarella" ? 19 : 13) * p.s)} rotate={p.rot} />
                  </g>
                  {c === "gorgonzola" && <circle cx={p.x + 2} cy={p.y} r="2" fill="#55766f" opacity=".8" />}
                </g>
              ))}
            </motion.g>
          ))}
          {scattered(tops, inner - 13)}
        </AnimatePresence>
        <Lighting r={90} />
      </>
    );
  } else if (kind === "ramen") {
    const broth = pick("broth")[0];
    const noodle = pick("noodle")[0];
    content = (
      <>
        <Bowl />
        <AnimatePresence>
          {broth && (
            <motion.g key={broth} {...fade}>
              <Surface d={blob("broth", 79, 1)} r={80} {...brothBase} filter={brothTint[broth]} />
              <circle cx="100" cy="100" r="78.5" fill="none" stroke="#000" strokeWidth="2" opacity=".14" />
              <radialGradient id="broth-depth"><stop offset=".55" stopColor="#3a1800" stopOpacity="0" /><stop offset="1" stopColor="#3a1800" stopOpacity=".38" /></radialGradient>
              <circle cx="100" cy="100" r="79" fill="url(#broth-depth)" />
              {scatter("oil", 16, 70).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={0.8 + (i % 3) * 0.7} fill="#ffd36b" fillOpacity=".3" stroke="#fff0b8" strokeWidth=".4" strokeOpacity=".7" />)}
            </motion.g>
          )}
          {noodle && (
            <motion.g key={noodle} {...fade}>
              {/* One large piece of a single photo keeps the strands whole; many small overlapping ones turn to mush. */}
              <Patch {...(noodle === "udon" ? { file: "udon", box: [120, 400, 390] as [number, number, number] } : { file: "noodles", box: [480, 545, 370] as [number, number, number] })} cx={100} cy={104} r={66} />
            </motion.g>
          )}
          {broth && <ellipse key="gloss" cx="72" cy="56" rx="34" ry="13" transform="rotate(-32 72 56)" fill="#fff" opacity=".13" style={{ filter: "blur(4px)" }} />}
          {tops.map((name) => {
            const spot = bowlSpots[name];
            if (spot) return <motion.g key={name} exit={{ opacity: 0 }} style={{ filter: "drop-shadow(0 2px 2px rgb(0 0 0 / .45))" }}><Drop animate={animate} delay={0} x={spot[0]} y={spot[1]}>{spot[2]}</Drop></motion.g>;
            return scattered([name], 34);
          })}
        </AnimatePresence>
      </>
    );
  } else if (kind === "gyoza") {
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

/** Option thumbnail. Ramen toppings are cropped close, or they would be specks in an empty bowl. */
export function LayerSwatch({ kind, layer, className }: { kind: string; layer: string; className?: string }) {
  const spot = kind === "ramen" && layer.startsWith("top:") ? bowlSpots[layer.slice(4)] : undefined;
  if (spot) return <svg viewBox="-32 -27 64 54" className={className} aria-hidden>{spot[2]}</svg>;
  return <DishArt art={kind} layers={[layer]} className={className} label="" />;
}

/** Fades a photo in if it is still loading when it appears. Already-loaded ones (and no-script visitors) just show. */
function fadeIn(el: HTMLImageElement | null) {
  if (!el || el.complete) return;
  el.style.opacity = "0";
  el.onload = el.onerror = () => { el.style.opacity = ""; };
}

export function DishImage({ item, className }: { item: { art: string; images: string[]; name: string }; className?: string }) {
  if (item.images[0])
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={fadeIn} src={item.images[0]} alt={item.name} loading="lazy" className={`photo aspect-square rounded-card object-cover ${className ?? ""}`} />;
  return <DishArt art={item.art} label={item.name} className={className} />;
}
