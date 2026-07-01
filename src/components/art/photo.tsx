"use client";
/** Ingredients cut out of real photos. Coordinates are pixels in the 1000 x 1000 source files in public/ingredients. */
import { useId } from "react";

type Point = [number, number];
const n2 = (v: number) => Math.round(v * 100) / 100;
const oval = (cx: number, cy: number, rx: number, ry = rx, tilt = 0): Point[] =>
  Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a), t = (tilt * Math.PI) / 180;
    return [n2(cx + x * Math.cos(t) - y * Math.sin(t)), n2(cy + x * Math.sin(t) + y * Math.cos(t))];
  });

/** A curved strip of a sliced ring (onion), from `from` to `to` degrees. */
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): Point[] => {
  const side = (k: number) => Array.from({ length: 14 }, (_, i): Point => {
    const a = ((from + ((to - from) * i) / 13) * Math.PI) / 180;
    return [n2(cx + rx * k * Math.cos(a)), n2(cy + ry * k * Math.sin(a))];
  });
  return [...side(1), ...side(0.72).reverse()];
};

export interface Cutout { src: string; points: Point[] }
const cut = (file: string, points: Point[]): Cutout => ({ src: `/ingredients/${file}.jpg`, points });

/** Several cuts per ingredient, so repeated toppings don't look stamped. */
export const cutouts = {
  pepperoni: [cut("meats", oval(397, 270, 37)), cut("meats", oval(828, 362, 38)), cut("meats", oval(557, 156, 36)), cut("meats", oval(655, 755, 36))],
  prosciutto: [
    cut("meats", [[84, 398], [126, 386], [172, 404], [174, 440], [160, 484], [92, 478]]),
    cut("meats", [[398, 618], [456, 590], [494, 648], [480, 692], [436, 694]]),
  ],
  basil: [
    cut("basil-cheese", [[352, 434], [362, 378], [386, 326], [430, 292], [478, 292], [494, 318], [505, 322], [482, 356], [456, 398], [414, 418], [380, 420]]),
    cut("basil-cheese", [[524, 330], [552, 302], [590, 296], [620, 312], [650, 338], [616, 356], [590, 380], [550, 374], [528, 352]]),
    cut("basil-cheese", [[338, 734], [356, 752], [388, 764], [398, 800], [388, 842], [362, 876], [330, 862], [300, 824], [294, 786], [318, 756]]),
  ],
  mushroom: [
    cut("crust-mushroom", [[298, 232], [312, 196], [348, 176], [390, 186], [394, 214], [370, 222], [380, 260], [350, 264], [336, 236], [320, 258], [302, 252]]),
    cut("crust-mushroom", [[196, 326], [206, 290], [240, 262], [278, 262], [276, 290], [258, 298], [290, 340], [262, 358], [232, 330], [226, 356], [202, 348]]),
    cut("crust-mushroom", [[334, 366], [350, 324], [392, 312], [436, 330], [438, 356], [408, 356], [428, 404], [398, 416], [372, 384], [362, 392], [340, 388]]),
    cut("crust-mushroom", [[366, 748], [382, 718], [400, 722], [406, 746], [438, 752], [460, 796], [434, 806], [396, 796], [372, 776]]),
  ],
  egg: [
    cut("egg-chashu", [[182, 346], [196, 288], [238, 246], [300, 222], [368, 222], [424, 244], [454, 284], [458, 340], [446, 398], [404, 444], [330, 474], [262, 470], [214, 436], [188, 396]]),
    cut("egg-chashu", [[460, 318], [476, 258], [514, 222], [576, 210], [644, 222], [704, 264], [742, 316], [748, 372], [724, 430], [672, 472], [600, 488], [536, 462], [488, 422], [466, 376]]),
  ],
  chashu: [cut("egg-chashu", [[200, 620], [244, 530], [306, 478], [380, 450], [470, 446], [576, 464], [586, 510], [650, 510], [666, 560], [676, 626], [648, 668], [598, 740], [500, 780], [384, 764], [308, 722], [300, 694], [236, 694], [204, 662]])],
  nori: [cut("nori-ramen", [[480, 6], [800, 4], [804, 236], [478, 240]])],
  olive: [cut("olives", oval(380, 240, 66, 72)), cut("olives", oval(434, 390, 72, 76)), cut("olives", oval(546, 478, 78, 68)), cut("olives", oval(416, 590, 80, 70)), cut("olives", oval(690, 535, 68, 66))],
  pepper: [cut("peppers", oval(246, 448, 76, 53)), cut("peppers", oval(415, 515, 82, 70, -15)), cut("peppers", oval(775, 508, 70, 62)), cut("peppers", oval(882, 746, 80, 66, 10))],
  onion: [cut("onion", arc(575, 295, 190, 208, 130, 310)), cut("onion", arc(619, 696, 210, 190, -40, 130)), cut("onion", arc(206, 264, 156, 162, 200, 370)), cut("onion", arc(303, 560, 148, 140, 20, 190))],
  scallion: [
    cut("scallion", [[668, 640], [722, 630], [760, 712], [752, 738], [706, 744], [670, 668]]),
    cut("scallion", [[655, 610], [760, 482], [780, 520], [690, 630], [664, 640]]),
    cut("scallion", [[398, 600], [414, 540], [514, 478], [508, 596], [468, 662], [400, 706]]),
    cut("scallion", [[543, 452], [574, 440], [622, 520], [624, 612], [598, 618], [548, 552]]),
    cut("scallion", [[305, 718], [332, 708], [390, 740], [420, 780], [416, 822], [384, 822], [322, 778]]),
  ],
} satisfies Record<string, Cutout[]>;

export type CutoutName = keyof typeof cutouts;

/** One cut-out, centred on the origin and `size` units wide or tall, whichever is larger. */
export function Cut({ piece, size }: { piece: Cutout; size: number }) {
  const id = useId();
  const xs = piece.points.map((p) => p[0]), ys = piece.points.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys), w = n2(Math.max(...xs) - x), h = n2(Math.max(...ys) - y);
  const scale = size / Math.max(w, h);
  const outline = piece.points.join(" ");
  return (
    <svg x={n2((-w * scale) / 2)} y={n2((-h * scale) / 2)} width={n2(w * scale)} height={n2(h * scale)} viewBox={`${x} ${y} ${w} ${h}`} overflow="visible">
      <clipPath id={id}><polygon points={outline} /></clipPath>
      <polygon points={outline} fill="#000" opacity=".2" transform={`translate(${n2(0.7 / scale)} ${n2(1.2 / scale)})`} />
      <image href={piece.src} width="1000" height="1000" preserveAspectRatio="none" clipPath={`url(#${id})`} />
    </svg>
  );
}

/** A soft-edged patch of texture (noodles, melted cheese) centred on (cx, cy). `box` is the source square. */
export function Patch({ file, box, cx, cy, r, rotate = 0, className }: {
  file: string; box: [number, number, number]; cx: number; cy: number; r: number; rotate?: number; className?: string;
}) {
  const id = useId();
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate})`} className={className}>
      <radialGradient id={`${id}g`}><stop offset=".62" stopColor="#fff" /><stop offset="1" stopColor="#000" /></radialGradient>
      <mask id={`${id}m`}><circle r={r} fill={`url(#${id}g)`} /></mask>
      <g mask={`url(#${id}m)`}>
        <svg x={-r} y={-r} width={r * 2} height={r * 2} viewBox={`${box[0]} ${box[1]} ${box[2]} ${box[2]}`}>
          <image href={`/ingredients/${file}.jpg`} width="1000" height="1000" />
        </svg>
      </g>
    </g>
  );
}

/** The charred rim of a real wood-fired pizza, between radii `inner` and `outer` at the centre of a 200-unit canvas. */
export function CrustRing({ outer, inner }: { outer: number; inner: number }) {
  const id = useId();
  const circle = (r: number) => `M${100 - r} 100a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  // The source pizza is centred on (493, 515). Only its upper-left quarter has no toppings reaching the rim,
  // so that quarter is turned four times to make the ring, with soft joins.
  const quarter = (
    <svg x={100 - outer} y={100 - outer} width={outer * 2} height={outer * 2} viewBox="80 118 826 794" preserveAspectRatio="none">
      <image href="/ingredients/crust.jpg" width="1000" height="1000" />
    </svg>
  );
  return (
    <g>
      <clipPath id={id}><path d={`${circle(outer)}${circle(inner)}`} clipRule="evenodd" /></clipPath>
      <filter id={`${id}b`} filterUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240"><feGaussianBlur stdDeviation="3.5" /></filter>
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><path d="M100 100L-12 110V-12H110Z" fill="#fff" filter={`url(#${id}b)`} /></mask>
      <g clipPath={`url(#${id})`}>
        {quarter}
        {[0, 90, 180, 270].map((turn) => <g key={turn} transform={`rotate(${turn} 100 100)`}><g mask={`url(#${id}m)`}>{quarter}</g></g>)}
      </g>
    </g>
  );
}

/** One light source over every layer, so pieces cut from different photos sit together. */
export function Lighting({ r }: { r: number }) {
  const id = useId();
  return (
    <g pointerEvents="none">
      <radialGradient id={id} cx=".38" cy=".32" r=".75">
        <stop offset="0" stopColor="#ffd9a0" stopOpacity=".16" /><stop offset=".55" stopColor="#ffb050" stopOpacity=".04" /><stop offset="1" stopColor="#3a1500" stopOpacity=".32" />
      </radialGradient>
      <circle cx="100" cy="100" r={r} fill={`url(#${id})`} />
    </g>
  );
}

/** A photographed surface (sauce, broth) filling the shape `d`, which fits a circle of radius `r` at the canvas centre. */
export function Surface({ d, file, box, r, filter }: { d: string; file: string; box: [number, number, number]; r: number; filter?: string }) {
  const id = useId();
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <svg x={100 - r} y={100 - r} width={r * 2} height={r * 2} viewBox={`${box[0]} ${box[1]} ${box[2]} ${box[2]}`} style={{ filter }}>
          <image href={`/ingredients/${file}.jpg`} width="1000" height="1000" />
        </svg>
      </g>
    </g>
  );
}

/** A photographed bowl seen from above. The source has a spoon in it, so only the rim is taken from the photo; the
 *  stretch of rim the spoon handle crosses is replaced by a turned copy of clean rim, and the inside is shaded. */
export function Bowl() {
  const id = useId();
  // In the source the rim is centred on (525, 492) with a radius of about 432 pixels. It is shown at radius 96.
  const rim = (
    <svg x="4" y="4" width="192" height="192" viewBox="93 60 864 864">
      <image href="/ingredients/bowl.jpg" width="1000" height="1000" />
    </svg>
  );
  return (
    <g>
      <clipPath id={`${id}r`}><circle cx="100" cy="100" r="95.6" /></clipPath>
      <filter id={`${id}b`}><feGaussianBlur stdDeviation="2.5" /></filter>
      <mask id={`${id}w`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><path d="M100 100L77 0H123Z" fill="#fff" filter={`url(#${id}b)`} /></mask>
      <radialGradient id={`${id}i`}><stop offset="0" stopColor="#dcdddd" /><stop offset=".75" stopColor="#cfd1d1" /><stop offset="1" stopColor="#e4e5e5" /></radialGradient>
      <g clipPath={`url(#${id}r)`}>
        {rim}
        <g mask={`url(#${id}w)`}><g transform="rotate(24 100 100)">{rim}</g></g>
      </g>
      <circle cx="100" cy="100" r="81" fill={`url(#${id}i)`} />
    </g>
  );
}
