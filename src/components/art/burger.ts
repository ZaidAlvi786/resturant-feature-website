/** How the burger and sandwich photo layers stack. Shared by the live builder, menu cards and the scroll animation. */

/** Listed bottom to top. `w` width, `ratio` photo height/width, `squash` flattens a photo shot from higher up,
 *  `rise` how far this layer's centre sits above the one below. Units are % of the burger's width. */
const parts = {
  "bottom-bun": { w: 84, ratio: 0.81, squash: 0.72, rise: 0, label: "Toasted bun" },
  "white-base": { w: 86, ratio: 0.81, squash: 0.72, rise: 0, label: "White bread" },
  "brown-base": { w: 86, ratio: 0.808, squash: 0.72, rise: 0, label: "Seeded bread" },
  lettuce: { w: 92, ratio: 0.833, squash: 0.55, rise: 10, label: "Crisp lettuce" },
  rocket: { w: 88, ratio: 1, squash: 0.45, rise: 9, label: "Rocket" },
  tomato: { w: 80, ratio: 0.733, squash: 0.62, rise: 5, label: "Ripe tomato" },
  cucumber: { w: 72, ratio: 0.944, squash: 0.52, rise: 4, label: "Cucumber" },
  patty: { w: 85, ratio: 0.77, squash: 0.7, rise: 6, label: "Chargrilled beef" },
  chicken: { w: 87, ratio: 0.774, squash: 0.7, rise: 6, label: "Crispy chicken" },
  ham: { w: 84, ratio: 0.724, squash: 0.62, rise: 6, label: "Ham" },
  sliced: { w: 80, ratio: 0.748, squash: 0.62, rise: 6, label: "Grilled chicken" },
  patty2: { w: 84, ratio: 0.77, squash: 0.7, rise: 9, label: "Second patty" },
  cheese: { w: 80, ratio: 0.76, squash: 0.68, rise: 7, label: "Melted cheddar" },
  egg: { w: 76, ratio: 0.704, squash: 0.6, rise: 7, label: "Fried egg" },
  bacon: { w: 80, ratio: 0.891, squash: 0.52, rise: 5, label: "Smoked bacon" },
  avocado: { w: 72, ratio: 0.914, squash: 0.52, rise: 4, label: "Avocado" },
  mushroom: { w: 70, ratio: 1, squash: 0.48, rise: 4, label: "Mushrooms" },
  pickles: { w: 68, ratio: 0.843, squash: 0.52, rise: 4, label: "Dill pickles" },
  onion: { w: 72, ratio: 0.733, squash: 0.55, rise: 3, label: "Red onion" },
  jalapeno: { w: 68, ratio: 0.727, squash: 0.55, rise: 3, label: "Jalapeño" },
  // Sauces go on last, just under the bun, so they are never hidden by a filling.
  ketchup: { w: 70, ratio: 0.836, squash: 0.52, rise: 3, label: "Ketchup" },
  mayo: { w: 68, ratio: 0.849, squash: 0.52, rise: 2, label: "Garlic mayo" },
  bbq: { w: 70, ratio: 0.891, squash: 0.52, rise: 2, label: "Smoky barbecue" },
  hot: { w: 66, ratio: 0.88, squash: 0.52, rise: 2, label: "Hot sauce" },
  "top-bun": { w: 86, ratio: 0.827, squash: 0.82, rise: 17, label: "Sesame bun" },
  "white-lid": { w: 86, ratio: 0.81, squash: 0.72, rise: 12, label: "White bread" },
  "brown-lid": { w: 86, ratio: 0.808, squash: 0.72, rise: 12, label: "Seeded bread" },
};
export type BurgerPart = keyof typeof parts;

/** Photos that live with the newer layers rather than the burger ones. */
const moved: Partial<Record<BurgerPart, string>> = {
  "white-base": "bread-white", "white-lid": "bread-white", "brown-base": "bread-brown", "brown-lid": "bread-brown",
  cucumber: "cucumber", rocket: "rocket", avocado: "avocado", ham: "ham", sliced: "sliced-chicken",
};
export const burgerImage = (part: BurgerPart) =>
  part === "mushroom" ? "/layers/pizza/mushroom.webp" : moved[part] ? `/layers/more/${moved[part]}.webp` : `/layers/burger/${part === "patty2" ? "patty" : part}.webp`;

export const burgerParts = Object.keys(parts) as BurgerPart[];
const n2 = (v: number) => Math.round(v * 100) / 100;

/** The buns (or bread) and chosen fillings at full size, with `level` counting up from the bottom. */
function measure(fillings: string[]) {
  let level = 0;
  // "white", "brown" or plain "bread" (nothing picked yet) make it a sandwich.
  const bread = fillings.includes("brown") ? "brown" : fillings.includes("white") || fillings.includes("bread") ? "white" : null;
  const ends: string[] = bread ? [`${bread}-base`, `${bread}-lid`] : ["bottom-bun", "top-bun"];
  const placed = burgerParts.filter((n) => ends.includes(n) || fillings.includes(n)).map((name) => {
    const p = parts[name];
    level += p.rise;
    return { name, lid: name === ends[1], label: p.label, w: p.w, h: n2(p.w * p.ratio * p.squash), level };
  });
  const low = Math.min(...placed.map((p) => p.level - p.h / 2));
  const high = Math.max(...placed.map((p) => p.level + p.h / 2));
  return { placed, low, high };
}

/** Places the stack in a `width` x `height` box, shrinking a tall one to fit. `x`,`y` are each layer's centre from the top left. */
export function burgerStack(fillings: string[], width = 100, height = 105) {
  const { placed, low, high } = measure(fillings);
  const k = Math.min(width / 100, (height * 0.96) / (high - low));
  const floor = (height - (high - low) * k) / 2;
  return placed.map((p) => ({ name: p.name, label: p.label, w: n2(p.w * k), h: n2(p.h * k), x: width / 2, y: n2(height - floor - (p.level - low) * k) }));
}

/** For a square box where only transforms animate: layers keep their size and the whole group is scaled by `scale`. */
export function burgerFit(fillings: string[]) {
  const { placed, low, high } = measure(fillings);
  const scale = n2(Math.min(1, 96 / (high - low)));
  const middle = (low + high) / 2;
  return { scale, bottom: n2(50 + ((high - low) / 2) * scale), layers: placed.map((p) => ({ ...p, y: n2(50 - (p.level - middle)) })) };
}
