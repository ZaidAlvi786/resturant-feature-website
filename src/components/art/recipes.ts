/** What goes into each dish and in what order, so the order tracker can put it together one ingredient at a time.
 *  Matched by dish name; a dish with no entry here and no layers of its own is shown as its photo. */
import { burgerParts, type BurgerPart } from "./burger";

const burger = (...fillings: string[]) => ["burger", ...fillings.map((f) => `add:${f}`)];
const sandwich = (...fillings: string[]) => ["sandwich", ...fillings.map((f) => `add:${f}`)];

export const recipes: Record<string, string[]> = {
  "classic beef burger": burger("lettuce", "tomato", "patty", "onion", "mayo"),
  "double cheeseburger": burger("patty", "patty2", "cheese", "pickles", "ketchup"),
  "crispy chicken burger": burger("lettuce", "chicken", "pickles", "mayo"),
  "bacon cheeseburger": burger("lettuce", "tomato", "patty", "cheese", "bacon"),
  "barbecue bacon burger": burger("patty", "bacon", "bbq"),
  "mushroom swiss burger": burger("patty", "cheese", "mushroom", "onion"),
  "smash burger": burger("patty", "patty2", "cheese", "pickles"),
  "avocado burger": burger("rocket", "tomato", "patty", "avocado"),
  "ham and cheese sandwich": sandwich("brown", "lettuce", "tomato", "ham", "cheese"),
  "club sandwich": sandwich("white", "lettuce", "tomato", "sliced", "bacon", "mayo"),
  "beef tacos": ["taco", "base:tortilla-corn", "main:mince", "top:salsa", "top:coriander"],
  "chickpea tacos": ["taco", "base:tortilla-corn", "main:chickpea", "top:salsa", "top:coriander"],
  "buffalo wings": ["wings", "main:wings-buffalo", "side:veg-sticks", "side:dip-ranch"],
  "crispy wings platter": ["wings", "main:wings-plain", "side:dip-ranch", "side:dip-ketchup"],
  "classic fries": ["fries", "main:fries-classic"],
  "seasoned fries with ranch": ["fries", "main:fries-spiced", "side:dip-ranch"],
  "tantanmen": ["ramen", "broth:miso", "noodle:ramen", "top:mince", "top:egg", "top:scallion"],
  "spicy greens ramen": ["ramen", "broth:miso", "noodle:ramen", "top:pak-choi", "top:scallion"],
  "garlic knots": ["plated", "main:garlic-knots", "top:garlic-butter", "top:parsley"],
  "burrata and tomato": ["bowl", "main:heirloom-tomato", "top:burrata", "top:basil-oil", "top:basil"],
  "tiramisu": ["plated", "main:ladyfingers", "top:mascarpone", "top:cocoa-square"],
  "sicilian lemonade": ["glass", "pour:pour-lemonade", "top:ice", "top:lemon-slice", "top:mint"],
  "blood orange soda": ["glass", "pour:pour-blood-orange", "top:ice", "top:blood-orange-slice"],
  "yuzu soda": ["glass", "pour:pour-yuzu", "top:ice", "top:yuzu-slice"],
  "iced matcha latte": ["glass", "pour:pour-milk", "pour:pour-matcha", "top:ice"],
  "pork gyoza": ["plated", "main:gyoza", "side:dip-vinegar"],
  "smashed cucumber": ["bowl", "main:smashed-cucumber", "top:garlic-chilli", "top:sesame"],
  "matcha cheesecake": ["plated", "main:sesame-crust", "top:matcha-wedge", "top:sesame"],
  "edamame": ["bowl", "main:edamame", "top:sea-salt"],
  "chicken karaage": ["plated", "main:karaage", "side:lemon-wedge"],
  "takoyaki": ["plated", "main:takoyaki", "top:takoyaki-sauce", "top:mayo-drizzle", "top:bonito"],
  "pork belly bao": ["plated", "main:bao", "top:shred-lettuce", "top:pork-belly"],
  "mochi trio": ["plated", "main:mochi", "top:rice-flour"],
};

/** Extras and sauces a guest can add that have no layer of their own in the menu, per kind of dish. */
const added: Record<string, Record<string, string>> = {
  burger: { "extra cheese": "add:cheese", "crispy bacon": "add:bacon", "fried egg": "add:egg", "ketchup": "add:ketchup", "garlic mayo": "add:mayo", "smoky barbecue": "add:bbq", "hot sauce": "add:hot" },
  sandwich: { "extra ham": "add:ham", "fried egg": "add:egg", "avocado": "add:avocado", "extra bacon": "add:bacon", "ketchup": "add:ketchup", "garlic mayo": "add:mayo", "smoky barbecue": "add:bbq", "hot sauce": "add:hot" },
  taco: { "guacamole": "top:guacamole", "sour cream": "side:dip-garlic" },
  wings: { "buffalo": "main:wings-buffalo", "smoky barbecue": "main:wings-bbq", "honey garlic": "main:wings-honey", "extra dip": "side:dip-cheese" },
  plated: { "tomato dip": "side:dip-ketchup", "espresso shot on the side": "side:espresso", "chilli oil": "side:dip-chilli", "japanese mayo": "side:dip-garlic", "whipped cream": "top:whipped-cream", "matcha sauce": "top:matcha-sauce" },
  bowl: { "extra burrata": "top:extra-burrata", "rocket": "main:rocket", "chilli garlic": "top:garlic-chilli" },
  fries: { "ketchup": "side:dip-ketchup", "garlic mayo": "side:dip-garlic", "cheese sauce": "top:drizzle-cheese" },
};

/** "No …" choices, by the ingredient names they take off the dish. */
const leftOut: Record<string, string[]> = {
  "lettuce": ["lettuce", "shred-lettuce"], "tomato": ["tomato"], "onion": ["onion"], "red onion": ["onion"], "pickles": ["pickles"], "cheese": ["cheese"],
  "slaw": ["lettuce"], "mayonnaise": ["mayo"], "mushroom": ["mushroom"], "mushrooms": ["mushroom"], "shiitake": ["mushroom"], "avocado": ["avocado"], "rocket": ["rocket"],
  "coriander": ["coriander"], "celery": ["veg-sticks"], "dip": ["dip-ranch", "dip-ketchup", "dip-cheese"], "ranch": ["dip-ranch"], "basil": ["basil"], "olives": ["olive"],
  "peppers": ["pepper"], "chilli honey": ["chilli"], "chilli flakes": ["chilli"], "chashu": ["chashu"], "egg": ["egg"], "spring onion": ["scallion"], "nori": ["nori"],
  "narutomaki": ["naruto"], "ginger": ["ginger"],
  "parsley": ["parsley"], "basil oil": ["basil-oil"], "black vinegar": ["dip-vinegar"], "garlic": ["garlic-chilli"], "sesame": ["sesame"], "salt": ["sea-salt"],
  "lemon": ["lemon-wedge"], "bonito flakes": ["bonito"], "sauce": ["takoyaki-sauce"], "ice": ["ice"], "minced pork": ["mince"], "pak choi": ["pak-choi"],
};

const nameOf = (layer: string) => layer.slice(layer.indexOf(":") + 1);
/** The order a cook would add things, which is also bottom to top. */
function rank(kind: string, layer: string) {
  const [group, name] = layer.split(":");
  if (kind === "burger" || kind === "sandwich") return name === "white" || name === "brown" ? -1 : burgerParts.indexOf(name as BurgerPart);
  // The small plates, desserts and drinks keep the order their recipe gives, with a bed of leaves underneath.
  if (kind === "plated" || kind === "bowl" || kind === "glass") return name === "rocket" ? -1 : 0;
  if (group === "top" && name.startsWith("drizzle")) return 5;
  return { crust: 0, broth: 0, base: 0, sauce: 1, noodle: 1, main: 2, cheese: 2, top: 3, protein: 4, side: 6 }[group] ?? 3;
}

export interface Dishlike { name: string; art: string | null; layers: string[]; choices?: string[] }

export function recipeFor(dish: Dishlike) {
  const [kind, ...own] = recipes[dish.name.toLowerCase()] ?? (dish.art ?? "plate").split("|");
  const choices = (dish.choices ?? []).map((c) => c.toLowerCase());
  let layers = [...own, ...dish.layers, ...choices.flatMap((c) => added[kind]?.[c] ?? [])].filter((l) => !l.startsWith("#"));
  // A chosen glaze, bread or broth replaces the usual one.
  for (const group of ["main:wings", "crust:", "broth:"]) {
    const picked = layers.filter((l) => l.startsWith(group));
    if (picked.length > 1) layers = layers.filter((l) => !l.startsWith(group) || l === picked[picked.length - 1]);
  }
  const gone = new Set(choices.flatMap((c) => (c.startsWith("no ") ? leftOut[c.slice(3)] ?? [] : [])));
  layers = layers.filter((l) => !gone.has(nameOf(l)));
  if (choices.includes("no seasoning")) layers = layers.map((l) => (l === "main:fries-spiced" ? "main:fries-classic" : l));
  if (kind === "pizza" && layers.length && !layers.some((l) => l.startsWith("crust:"))) layers.push("crust:classic");
  layers = [...new Set(layers)].sort((a, b) => rank(kind, a) - rank(kind, b));
  return { kind, layers, stacked: kind === "burger" || kind === "sandwich" };
}

const words: Record<string, string> = {
  "add:patty": "the beef patty", "add:patty2": "a second patty", "add:chicken": "the crispy chicken", "add:sliced": "grilled chicken", "add:cheese": "the cheddar",
  "add:egg": "a fried egg", "add:bacon": "crispy bacon", "add:onion": "red onion", "add:pickles": "dill pickles", "add:jalapeno": "jalapeños", "add:mushroom": "the mushrooms",
  "add:mayo": "garlic mayo", "add:bbq": "barbecue sauce", "add:hot": "hot sauce", "top:shred-cheese": "cheese", "top:shred-lettuce": "shredded lettuce",
  "top:olive": "black olives", "top:pepper": "green pepper", "top:onion": "red onion", "top:scallion": "spring onion", "top:egg": "the ajitama egg", "top:naruto": "narutomaki",
  "top:ginger": "pickled ginger", "top:mushroom": "mushrooms", "protein:chicken-fan": "grilled chicken", "protein:chickpea": "spiced chickpeas",
};
const filling: Record<string, string> = { "mince": "chopped beef", "diced-chicken": "grilled chicken", "chickpea": "spiced chickpeas", "leaves": "mixed leaves" };

/** Ingredients whose step needs its own wording: what the cook is doing, and the short name for the checklist. */
const special: Record<string, [string, string]> = {
  "garlic-knots": ["Arranging the knots", "knots"], "garlic-butter": ["Brushing on garlic butter", "garlic butter"], "parsley": ["Sprinkling parsley", "parsley"],
  "heirloom-tomato": ["Slicing the tomatoes", "tomatoes"], "burrata": ["Placing the burrata", "burrata"], "extra-burrata": ["Adding more burrata", "extra burrata"], "basil-oil": ["Drizzling basil oil", "basil oil"],
  "ladyfingers": ["Soaking the savoiardi", "savoiardi"], "mascarpone": ["Spreading the mascarpone", "mascarpone"], "cocoa-square": ["Dusting with cocoa", "cocoa"], "espresso": ["Pulling an espresso", "espresso"],
  "pour-lemonade": ["Pouring the lemonade", "lemonade"], "pour-blood-orange": ["Pouring blood orange soda", "soda"], "pour-yuzu": ["Pouring yuzu soda", "soda"],
  "pour-milk": ["Pouring cold milk", "milk"], "pour-matcha": ["Swirling in the matcha", "matcha"], "ice": ["Dropping in the ice", "ice"],
  "lemon-slice": ["Adding a lemon slice", "lemon"], "blood-orange-slice": ["Adding blood orange", "orange"], "yuzu-slice": ["Adding a slice of yuzu", "yuzu"], "mint": ["Finishing with mint", "mint"],
  "gyoza": ["Crisping the gyoza", "gyoza"], "dip-vinegar": ["Pouring black vinegar", "black vinegar"], "dip-chilli": ["Spooning chilli oil", "chilli oil"],
  "smashed-cucumber": ["Smashing the cucumber", "cucumber"], "garlic-chilli": ["Scattering garlic and chilli", "garlic"], "sesame": ["Toasting sesame on top", "sesame"],
  "edamame": ["Steaming the edamame", "edamame"], "sea-salt": ["Sprinkling sea salt", "sea salt"],
  "sesame-crust": ["Laying the sesame base", "sesame base"], "matcha-wedge": ["Setting the matcha cheesecake", "cheesecake"], "whipped-cream": ["Piping whipped cream", "cream"], "matcha-sauce": ["Drizzling matcha sauce", "matcha sauce"],
  "karaage": ["Frying the karaage", "karaage"], "lemon-wedge": ["Cutting a lemon wedge", "lemon"],
  "takoyaki": ["Turning the takoyaki", "takoyaki"], "takoyaki-sauce": ["Brushing on takoyaki sauce", "sauce"], "mayo-drizzle": ["Drizzling Japanese mayo", "mayo"], "bonito": ["Showering bonito flakes", "bonito"],
  "bao": ["Steaming the buns", "bao buns"], "pork-belly": ["Tucking in the pork belly", "pork belly"],
  "mochi": ["Shaping the mochi", "mochi"], "rice-flour": ["Dusting with rice flour", "rice flour"],
  "mince": ["Spooning on minced pork", "minced pork"], "pak-choi": ["Laying in the pak choi", "pak choi"],
};

/** "add:tomato" reads as "Adding tomato", in the words a cook would use for that step. */
export function stepLabel(layer: string): string {
  const [group, name] = layer.split(":");
  const plain = name.replace(/^(tortilla|wings|fries|drizzle|dip)-/, "").replace(/-/g, " ");
  // The taco builder's minced beef shares a name with the ramen's minced pork.
  if (layer !== "main:mince" && special[name]) return special[name][0];
  if (group === "crust") return "Stretching the dough";
  if (name === "white" || name === "brown") return "Laying the bread";
  if (group === "sauce") return `Spreading the ${plain} sauce`.replace("cream sauce", "white cream");
  if (group === "cheese") return `Scattering the ${plain}`;
  if (group === "broth") return `Ladling the ${plain} broth`;
  if (group === "noodle") return `Adding the ${plain} noodles`;
  if (group === "base") return "Warming the tortillas";
  if (name.startsWith("wings-")) return name === "wings-plain" ? "Plating the crispy wings" : `Tossing the wings in ${plain === "bbq" ? "barbecue" : plain} sauce`;
  if (name.startsWith("fries-")) return "Piling up the fries";
  if (group === "side") return name === "veg-sticks" ? "Cutting the celery and carrot" : `Setting the ${plain} dip on the side`;
  if (name.startsWith("drizzle-")) return `Drizzling the ${plain === "cheese" ? "cheese sauce" : plain}`;
  return `Adding ${words[layer] ?? filling[name] ?? plain}`;
}

/** Short name for the ingredient checklist. */
export const chipLabel = (layer: string) =>
  (layer !== "main:mince" && special[nameOf(layer)]?.[1]) || stepLabel(layer).replace(/^(Adding|Spreading|Scattering|Ladling|Drizzling|Piling up|Plating|Setting|Laying|Cutting|Warming|Stretching|Tossing the wings in) (the |a )?/, "")
    .replace(/ (dip )?on the side$/, (m) => (m.includes("dip") ? " dip" : ""));
