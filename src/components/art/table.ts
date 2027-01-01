/** Small plates, desserts and drinks. Their layers go on in the order the recipe lists them, each at its own place.
 *  Sizes and positions are in % of the square box. Photos are in public/layers/more. */
export interface Spot { w: number; x?: number; y?: number; enter?: "spread" | "drop"; sprinkle?: boolean; file?: string; also?: { x: number; y: number }[] }

export const tableBase = { plated: "plate", bowl: "salad-bowl", glass: "cup" };

const pour: Spot = { w: 67, enter: "spread" };
const slice: Spot = { w: 31, x: 66, y: 34 };

export const spots: Record<string, Spot> = {
  "garlic-knots": { w: 64 }, "garlic-butter": { w: 56, enter: "spread" }, "parsley": { w: 58, sprinkle: true },
  "heirloom-tomato": { w: 68 }, "burrata": { w: 34 }, "extra-burrata": { w: 24, x: 68, y: 67, file: "burrata" }, "basil-oil": { w: 58, enter: "spread" }, "basil": { w: 26, y: 40 }, "rocket": { w: 74 },
  "ladyfingers": { w: 52 }, "mascarpone": { w: 52, enter: "spread" }, "cocoa-square": { w: 52, enter: "spread" }, "espresso": { w: 29, x: 81, y: 24 },
  "pour-lemonade": pour, "pour-blood-orange": pour, "pour-yuzu": pour, "pour-milk": pour, "pour-matcha": { w: 64, enter: "spread" },
  "ice": { w: 47 }, "lemon-slice": slice, "blood-orange-slice": slice, "yuzu-slice": slice, "mint": { w: 27, x: 39, y: 39 },
  "gyoza": { w: 68 }, "dip-vinegar": { w: 27, x: 79, y: 77 }, "dip-chilli": { w: 26, x: 21, y: 77 }, "dip-ketchup": { w: 25, x: 19, y: 24 }, "dip-garlic": { w: 25, x: 81, y: 76 },
  "smashed-cucumber": { w: 66 }, "garlic-chilli": { w: 36, sprinkle: true }, "sesame": { w: 44, sprinkle: true }, "edamame": { w: 68 }, "sea-salt": { w: 36, sprinkle: true },
  "sesame-crust": { w: 68 }, "matcha-wedge": { w: 68, y: 47 }, "whipped-cream": { w: 30, x: 64, y: 36 }, "matcha-sauce": { w: 54, enter: "spread" },
  "karaage": { w: 64 }, "lemon-wedge": { w: 27, x: 80, y: 75 },
  "takoyaki": { w: 66 }, "takoyaki-sauce": { w: 60, enter: "spread" }, "mayo-drizzle": { w: 58, enter: "spread" }, "bonito": { w: 34, sprinkle: true },
  "bao": { w: 74 }, "shred-lettuce": { w: 27, x: 32, also: [{ x: 68, y: 50 }] }, "pork-belly": { w: 62 },
  "mochi": { w: 58 }, "rice-flour": { w: 38, sprinkle: true },
};
