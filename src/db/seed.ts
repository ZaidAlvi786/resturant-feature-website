/** Demo data for two fictional restaurants. Also provides `createTenant`, used to onboard real ones. */
import { hashPassword, randomToken } from "../lib/crypto";
import type { Db } from "./client";
import { addDemoPhotos } from "./demo-photos";

type Opt = [name: string, price: number, layer: string | null];
type Group = [name: string, min: number, max: number, options: Opt[]];
interface SeedItem {
  cat: string; name: string; desc: string; price: number; art: string; prep?: number; builder?: boolean;
  flags?: ("featured" | "popular" | "chef")[]; diet?: string[]; allergens?: string[]; ingredients?: string[];
  discount?: number; sizes?: [string, number][]; groups?: Group[];
}

export async function createTenant(db: Db, t: {
  slug: string; name: string; domains: string[]; ownerEmail: string; ownerName: string; password: string; tables?: number;
}) {
  const [tenant] = await db.query<{ id: string }>("insert into tenants (slug) values ($1) returning id", [t.slug]);
  for (const [i, domain] of t.domains.entries())
    await db.query("insert into tenant_domains (domain, tenant_id, is_primary) values ($1,$2,$3)", [domain.toLowerCase(), tenant.id, i === 0]);
  await db.query("insert into restaurant_settings (tenant_id, name, theme) values ($1,$2,$3)", [tenant.id, t.name, JSON.stringify(neutralTheme)]);
  await addStaff(db, tenant.id, t.ownerEmail, t.ownerName, "owner", t.password);
  for (let n = 1; n <= (t.tables ?? 0); n++) {
    const [table] = await db.query<{ id: string }>("insert into dining_tables (tenant_id, number, seats) values ($1,$2,$3) returning id",
      [tenant.id, n, n % 3 === 0 ? 6 : n % 2 === 0 ? 4 : 2]);
    await db.query("insert into table_qr_codes (tenant_id, table_id, token) values ($1,$2,$3)", [tenant.id, table.id, randomToken(16)]);
  }
  return tenant.id;
}

export async function addStaff(db: Db, tenantId: string, email: string, name: string, role: string, password: string) {
  const [user] = await db.query<{ id: string }>(
    `insert into users (email, name, password_hash, password_set_at) values ($1,$2,$3,now()) on conflict (email) do update set email = excluded.email returning id`,
    [email.toLowerCase(), name, await hashPassword(password)]);
  await db.query("insert into memberships (user_id, tenant_id, role) values ($1,$2,$3) on conflict do nothing", [user.id, tenantId, role]);
}

const neutralTheme = {
  bg: "#f7f5f1", surface: "#ffffff", ink: "#1c1b19", muted: "#6b6760", line: "#e4e0d8",
  accent: "#1c1b19", accentInk: "#ffffff", display: "fraunces", radius: "10px",
};

async function addMenu(db: Db, tenantId: string, categories: [string, string][], items: SeedItem[], firstSort = 0) {
  const ids = new Map<string, string>();
  for (const [i, [name, station]] of categories.entries()) {
    const [found] = await db.query<{ id: string }>("update menu_categories set sort=$3 where tenant_id=$1 and name=$2 returning id", [tenantId, name, i]);
    const [row] = found ? [found] : await db.query<{ id: string }>(
      "insert into menu_categories (tenant_id, name, sort, station) values ($1,$2,$3,$4) returning id", [tenantId, name, i, station]);
    ids.set(name, row.id);
  }
  for (const [sort, it] of items.entries()) {
    const flags = it.flags ?? [];
    const slug = it.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if ((await db.query("select 1 from menu_items where tenant_id=$1 and slug=$2", [tenantId, slug])).length) continue;
    const [item] = await db.query<{ id: string }>(
      `insert into menu_items (tenant_id, category_id, slug, name, description, price, discount_percent, art, builder,
        ingredients, allergens, diet, prep_minutes, featured, popular, chef_pick, sort)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) returning id`,
      [tenantId, ids.get(it.cat), slug, it.name, it.desc, it.price, it.discount ?? 0,
        it.art, it.builder ?? false, it.ingredients ?? [], it.allergens ?? [], it.diet ?? [], it.prep ?? null,
        flags.includes("featured"), flags.includes("popular"), flags.includes("chef"), firstSort + sort]);
    for (const [i, [name, delta]] of (it.sizes ?? []).entries())
      await db.query("insert into menu_item_variants (tenant_id, item_id, name, price_delta, is_default, sort) values ($1,$2,$3,$4,$5,$6)",
        [tenantId, item.id, name, delta, delta === 0, i]);
    for (const [g, [name, min, max, options]] of (it.groups ?? []).entries()) {
      const [group] = await db.query<{ id: string }>(
        "insert into add_on_groups (tenant_id, item_id, name, min_select, max_select, sort) values ($1,$2,$3,$4,$5,$6) returning id",
        [tenantId, item.id, name, min, max, g]);
      for (const [o, [label, price, layer]] of options.entries())
        await db.query("insert into add_ons (tenant_id, group_id, name, price, layer, sort) values ($1,$2,$3,$4,$5,$6)",
          [tenantId, group.id, label, price, layer, o]);
    }
  }
}

const sizes: [string, number][] = [["Small 25cm", -300], ["Medium 30cm", 0], ["Large 36cm", 450]];
const extras: Group = ["Extras", 0, 3, [["Extra mozzarella", 180, "cheese:mozzarella"], ["Fresh basil", 80, "top:basil"], ["Chilli flakes", 0, "top:chilli"]]];
const crust: Group = ["Crust", 1, 1, [["Classic", 0, "crust:classic"], ["Thin", 0, "crust:thin"], ["Cheese-filled", 250, "crust:cheese"]]];

const fornoItems: SeedItem[] = [
  { cat: "Pizza", name: "Build your own", desc: "Start with the dough and watch your pizza come together.", price: 1100, art: "pizza", builder: true, prep: 18, sizes,
    flags: ["featured"], allergens: ["gluten", "milk"], groups: [
      crust,
      ["Sauce", 1, 1, [["Tomato", 0, "sauce:tomato"], ["White cream", 50, "sauce:cream"], ["Basil pesto", 150, "sauce:pesto"]]],
      ["Cheese", 0, 3, [["Mozzarella", 0, "cheese:mozzarella"], ["Smoked scamorza", 180, "cheese:scamorza"], ["Gorgonzola", 200, "cheese:gorgonzola"]]],
      ["Toppings", 0, 6, [["Pepperoni", 220, "top:pepperoni"], ["Mushroom", 150, "top:mushroom"], ["Black olives", 120, "top:olive"],
        ["Red onion", 100, "top:onion"], ["Green pepper", 100, "top:pepper"], ["Fresh basil", 80, "top:basil"], ["Prosciutto", 280, "top:prosciutto"]]],
    ] },
  { cat: "Pizza", name: "Margherita", desc: "San Marzano tomato, fior di latte, basil and olive oil.", price: 1200, art: "pizza|sauce:tomato|cheese:mozzarella|top:basil", prep: 14, sizes, groups: [crust, extras], flags: ["popular", "featured"], diet: ["vegetarian"], allergens: ["gluten", "milk"], ingredients: ["tomato", "mozzarella", "basil", "olive oil"] },
  { cat: "Pizza", name: "Diavola", desc: "Spicy salami, tomato, mozzarella and chilli honey.", price: 1500, art: "pizza|sauce:tomato|cheese:mozzarella|top:pepperoni|top:chilli", prep: 15, sizes, groups: [crust, extras], flags: ["popular", "chef"], allergens: ["gluten", "milk"], ingredients: ["salami", "tomato", "mozzarella", "chilli honey"] },
  { cat: "Pizza", name: "Bosco", desc: "Roasted mushrooms, cream, scamorza and red onion.", price: 1550, art: "pizza|sauce:cream|cheese:scamorza|top:mushroom|top:onion", prep: 15, sizes, groups: [crust, extras], flags: ["chef"], diet: ["vegetarian"], allergens: ["gluten", "milk"] },
  { cat: "Pizza", name: "Verde", desc: "Basil pesto, mozzarella, peppers and olives.", price: 1450, art: "pizza|sauce:pesto|cheese:mozzarella|top:pepper|top:olive", prep: 15, sizes, groups: [crust, extras], diet: ["vegetarian"], allergens: ["gluten", "milk", "tree nuts"], discount: 15 },
  { cat: "Sides", name: "Garlic knots", desc: "Six knots brushed with garlic butter and parsley.", price: 650, art: "bread", prep: 8, flags: ["popular"], diet: ["vegetarian"], allergens: ["gluten", "milk"] },
  { cat: "Salads", name: "Burrata and tomato", desc: "Creamy burrata, heirloom tomatoes, basil oil.", price: 1150, art: "salad|top:tomato|top:burrata|top:basil", prep: 7, flags: ["featured", "chef"], diet: ["vegetarian", "gluten free"], allergens: ["milk"] },
  { cat: "Desserts", name: "Tiramisu", desc: "Espresso-soaked savoiardi and mascarpone, made daily.", price: 750, art: "dessert", prep: 3, flags: ["popular"], allergens: ["gluten", "milk", "egg"] },
  { cat: "Drinks", name: "Sicilian lemonade", desc: "Cloudy lemon soda over ice.", price: 450, art: "drink|#e9c94a", prep: 2, diet: ["vegan"] },
  { cat: "Drinks", name: "Blood orange soda", desc: "Bittersweet and bright.", price: 450, art: "drink|#d2582c", prep: 2, diet: ["vegan"] },
];

const sauce: Group = ["Sauce", 0, 2, [["Ketchup", 0, null], ["Garlic mayo", 50, null], ["Smoky barbecue", 50, null], ["Hot sauce", 0, null]]];
const burgerExtras: Group = ["Extras", 0, 3, [["Extra cheese", 100, null], ["Crispy bacon", 180, null], ["Fried egg", 120, null]]];
const wingSauce: Group = ["Wing sauce", 1, 1, [["Buffalo", 0, null], ["Smoky barbecue", 0, null], ["Honey garlic", 0, null]]];
const tacoExtras: Group = ["Extras", 0, 3, [["Guacamole", 150, null], ["Sour cream", 80, null], ["Pickled chilli", 0, null]]];
const dip: Group = ["Dip", 0, 2, [["Ketchup", 0, null], ["Garlic mayo", 50, null], ["Cheese sauce", 100, null]]];

/** Added after the first demo menu; `demo-menu` in scripts/db.ts adds these to an existing database. */
const fornoMore: SeedItem[] = [
  { cat: "Burgers", name: "Classic beef burger", desc: "Beef patty, lettuce, tomato, onion and house sauce in a brioche bun.", price: 1150, art: "plate", prep: 12, groups: [burgerExtras, sauce], flags: ["popular", "featured"], allergens: ["gluten", "milk", "egg"] },
  { cat: "Burgers", name: "Double cheeseburger", desc: "Two patties, double cheese and pickles.", price: 1400, art: "plate", prep: 14, groups: [burgerExtras, sauce], flags: ["chef"], allergens: ["gluten", "milk", "egg", "sesame"] },
  { cat: "Burgers", name: "Crispy chicken burger", desc: "Fried chicken with creamy slaw in a brioche bun.", price: 1200, art: "plate", prep: 13, groups: [burgerExtras, sauce], allergens: ["gluten", "milk", "egg"] },
  { cat: "Sandwiches", name: "Ham and cheese sandwich", desc: "Ham, cheese, tomato and lettuce on seeded brown bread.", price: 900, art: "plate", prep: 7, groups: [sauce], allergens: ["gluten", "milk"] },
  { cat: "Sandwiches", name: "Club sandwich", desc: "Three layers of toasted bread with a savoury filling and salad.", price: 1100, art: "plate", prep: 10, groups: [sauce], flags: ["popular"], allergens: ["gluten", "milk", "egg"] },
  { cat: "Tacos", name: "Beef tacos", desc: "Three soft tacos with chopped beef, onion and coriander.", price: 1000, art: "plate", prep: 10, groups: [tacoExtras], flags: ["popular"] },
  { cat: "Tacos", name: "Chickpea tacos", desc: "Three tacos with spiced chickpeas, tomato and lime.", price: 900, art: "plate", prep: 9, groups: [tacoExtras], diet: ["vegan"] },
  { cat: "Wings", name: "Buffalo wings", desc: "Sticky hot wings with a creamy dip and celery.", price: 950, art: "plate", prep: 14, groups: [wingSauce], flags: ["popular"], allergens: ["milk"] },
  { cat: "Wings", name: "Crispy wings platter", desc: "A sharing platter of crisp wings with dip.", price: 1500, art: "plate", prep: 18, groups: [wingSauce], allergens: ["milk", "gluten"] },
  { cat: "Fries", name: "Classic fries", desc: "Thin-cut, double-fried and salted.", price: 450, art: "plate", prep: 6, groups: [dip], diet: ["vegan"] },
  { cat: "Fries", name: "Seasoned fries with ranch", desc: "Spiced fries with a ranch dip.", price: 600, art: "plate", prep: 7, groups: [dip], diet: ["vegetarian"], allergens: ["milk", "egg"] },
  // Later burgers go at the end so the sort order of the dishes above never shifts.
  ...([
    ["Bacon cheeseburger", "Beef patty, cheese, crispy bacon, lettuce and tomato.", 1300],
    ["Barbecue bacon burger", "Beef patty, bacon and smoky barbecue sauce.", 1350],
    ["Mushroom Swiss burger", "Beef patty topped with mushrooms and melted cheese.", 1300],
    ["Smash burger", "Two thin, crisp-edged patties with cheese and pickles.", 1250],
    ["Avocado burger", "Crispy patty with avocado, tomato and rocket.", 1300],
  ] as const).map(([name, desc, price]): SeedItem => (
    { cat: "Burgers", name, desc, price, art: "plate", prep: 13, groups: [burgerExtras, sauce], allergens: ["gluten", "milk", "egg"] })),
  { cat: "Burgers", name: "Build your burger", desc: "Stack it your way and watch every layer land.", price: 900, art: "burger", builder: true, prep: 14,
    allergens: ["gluten", "milk", "egg", "sesame"], groups: [
      ["Patty", 1, 1, [["Chargrilled beef", 0, "add:patty"], ["Crispy chicken", 0, "add:chicken"]]],
      ["Double up", 0, 1, [["Second beef patty", 300, "add:patty2"]]],
      ["Cheese", 0, 1, [["Cheddar", 100, "add:cheese"]]],
      ["Toppings", 0, 7, [["Lettuce", 0, "add:lettuce"], ["Tomato", 0, "add:tomato"], ["Red onion", 0, "add:onion"], ["Dill pickles", 0, "add:pickles"],
        ["Jalapeños", 50, "add:jalapeno"], ["Crispy bacon", 180, "add:bacon"], ["Fried egg", 120, "add:egg"]]],
      ["Sauce", 0, 2, [["Ketchup", 0, "add:ketchup"], ["Garlic mayo", 50, "add:mayo"], ["Smoky barbecue", 50, "add:bbq"], ["Hot sauce", 0, "add:hot"]]],
    ] },
  // Builders for the other kinds of dish. Kept last for the same reason.
  { cat: "Sandwiches", name: "Build your sandwich", desc: "Pick your bread and fill it your way.", price: 700, art: "sandwich", builder: true, prep: 9,
    allergens: ["gluten", "milk", "egg"], groups: [
      ["Bread", 1, 1, [["White bread", 0, "add:white"], ["Seeded brown", 0, "add:brown"]]],
      ["Filling", 0, 2, [["Ham", 200, "add:ham"], ["Grilled chicken", 250, "add:sliced"], ["Cheddar", 100, "add:cheese"], ["Fried egg", 120, "add:egg"], ["Crispy bacon", 180, "add:bacon"]]],
      ["Salad", 0, 6, [["Lettuce", 0, "add:lettuce"], ["Tomato", 0, "add:tomato"], ["Cucumber", 0, "add:cucumber"], ["Red onion", 0, "add:onion"], ["Dill pickles", 0, "add:pickles"], ["Avocado", 150, "add:avocado"]]],
      ["Sauce", 0, 2, [["Ketchup", 0, "add:ketchup"], ["Garlic mayo", 50, "add:mayo"], ["Smoky barbecue", 50, "add:bbq"], ["Hot sauce", 0, "add:hot"]]],
    ] },
  { cat: "Tacos", name: "Build your tacos", desc: "Three tacos, all made the way you stack this one.", price: 800, art: "taco", builder: true, prep: 10,
    allergens: ["gluten", "milk"], groups: [
      ["Tortilla", 1, 1, [["Soft corn", 0, "base:tortilla-corn"], ["Flour", 0, "base:tortilla-flour"]]],
      ["Filling", 1, 1, [["Chopped beef", 200, "main:mince"], ["Grilled chicken", 200, "main:diced-chicken"], ["Spiced chickpeas", 0, "main:chickpea"]]],
      ["Toppings", 0, 5, [["Shredded lettuce", 0, "top:shred-lettuce"], ["Cheese", 80, "top:shred-cheese"], ["Fresh salsa", 0, "top:salsa"], ["Guacamole", 150, "top:guacamole"], ["Coriander", 0, "top:coriander"]]],
      ["Sauce", 0, 2, [["Cheese sauce", 100, "top:drizzle-cheese"], ["Garlic mayo on the side", 50, "side:dip-garlic"]]],
    ] },
  { cat: "Wings", name: "Build your wings", desc: "Choose the glaze, the dips and how hungry you are.", price: 900, art: "wings", builder: true, prep: 16,
    allergens: ["milk", "gluten", "egg", "sesame"], sizes: [["6 pieces", 0], ["10 pieces", 500], ["16 pieces", 1100]], groups: [
      ["Flavour", 1, 1, [["Plain crispy", 0, "main:wings-plain"], ["Buffalo", 0, "main:wings-buffalo"], ["Smoky barbecue", 0, "main:wings-bbq"], ["Honey garlic", 50, "main:wings-honey"]]],
      ["Sides", 0, 1, [["Celery and carrot", 100, "side:veg-sticks"]]],
      ["Dips", 0, 3, [["Ranch", 80, "side:dip-ranch"], ["Cheese sauce", 100, "side:dip-cheese"], ["Ketchup", 0, "side:dip-ketchup"]]],
    ] },
  { cat: "Fries", name: "Build your fries", desc: "Choose your fries, load them up and pick a dip.", price: 400, art: "fries", builder: true, prep: 8,
    allergens: ["milk", "egg"], sizes: [["Regular", 0], ["Large", 200]], groups: [
      ["Fries", 1, 1, [["Classic", 0, "main:fries-classic"], ["Spiced", 50, "main:fries-spiced"], ["Sweet potato", 150, "main:fries-sweet"]]],
      ["Load them", 0, 4, [["Cheese sauce", 100, "top:drizzle-cheese"], ["Bacon bits", 180, "top:bacon-bits"], ["Grilled chicken", 250, "top:diced-chicken"], ["Coriander", 0, "top:coriander"]]],
      ["Dips", 0, 2, [["Ketchup", 0, "side:dip-ketchup"], ["Garlic mayo", 50, "side:dip-garlic"], ["Ranch", 80, "side:dip-ranch"]]],
    ] },
  { cat: "Salads", name: "Build your salad", desc: "Start with the leaves and add what you like.", price: 700, art: "greens", builder: true, prep: 8,
    allergens: ["milk", "gluten", "egg"], groups: [
      ["Leaves", 1, 1, [["Mixed leaves", 0, "main:leaves"], ["Romaine", 0, "main:romaine"], ["Rocket", 50, "main:rocket"]]],
      ["Protein", 0, 1, [["Grilled chicken", 300, "protein:chicken-fan"], ["Spiced chickpeas", 150, "protein:chickpea"]]],
      ["Toppings", 0, 6, [["Cucumber", 0, "top:cucumber"], ["Cherry tomatoes", 0, "top:cherry-tomato"], ["Avocado", 150, "top:avocado"], ["Feta", 120, "top:feta"], ["Croutons", 50, "top:crouton"], ["Bacon bits", 180, "top:bacon-bits"]]],
      ["Dressing", 0, 1, [["Balsamic", 0, "top:drizzle-balsamic"], ["Garlic dressing", 0, "side:dip-garlic"], ["Ranch", 50, "side:dip-ranch"]]],
    ] },
];
const fornoCategories: [string, string][] = [["Pizza", "oven"], ["Burgers", "grill"], ["Sandwiches", "grill"], ["Tacos", "grill"], ["Wings", "fry"],
  ["Fries", "fry"], ["Sides", "oven"], ["Salads", "cold"], ["Desserts", "cold"], ["Drinks", "bar"]];

/** Choices that let a guest adjust an ordinary dish: things to leave out, extras and preferences. All optional. */
const free = (name: string, ...options: string[]): Group => [name, 0, 1, options.map((o): Opt => [o, 0, null])];
const leaveOut = (...things: string[]): Group => ["Leave out", 0, things.length, things.map((t): Opt => [`No ${t}`, 0, null])];
const add = (...options: [string, number][]): Group => ["Add", 0, options.length, options.map(([n, p]): Opt => [n, p, null])];
const spice = free("Spice level", "Mild", "Extra hot");
const ice = free("Ice", "No ice", "Extra ice");
const burger = leaveOut("lettuce", "tomato", "onion", "pickles", "cheese");
const custom: Record<string, Record<string, Group[]>> = {
  forno: {
    "margherita": [leaveOut("basil", "olive oil")], "diavola": [leaveOut("chilli honey", "chilli flakes")], "bosco": [leaveOut("mushroom", "red onion")], "verde": [leaveOut("peppers", "olives")],
    "classic-beef-burger": [burger], "double-cheeseburger": [burger], "crispy-chicken-burger": [leaveOut("slaw", "pickles"), spice],
    "bacon-cheeseburger": [burger], "barbecue-bacon-burger": [burger], "mushroom-swiss-burger": [leaveOut("mushrooms", "cheese", "onion")], "smash-burger": [burger], "avocado-burger": [leaveOut("avocado", "tomato", "rocket")],
    "ham-and-cheese-sandwich": [leaveOut("tomato", "lettuce", "cheese"), add(["Extra ham", 200], ["Fried egg", 120])],
    "club-sandwich": [leaveOut("tomato", "lettuce", "mayonnaise"), add(["Avocado", 150], ["Extra bacon", 180])],
    "beef-tacos": [leaveOut("onion", "coriander"), spice], "chickpea-tacos": [leaveOut("tomato", "lime"), spice],
    "buffalo-wings": [leaveOut("celery", "dip"), spice], "crispy-wings-platter": [leaveOut("dip"), add(["Extra dip", 80])],
    "classic-fries": [leaveOut("salt")], "seasoned-fries-with-ranch": [leaveOut("seasoning", "ranch")],
    "garlic-knots": [leaveOut("parsley"), add(["Tomato dip", 80])],
    "burrata-and-tomato": [leaveOut("basil oil"), add(["Extra burrata", 350], ["Rocket", 80])],
    "tiramisu": [add(["Extra cocoa", 0], ["Espresso shot on the side", 150])],
    "sicilian-lemonade": [ice, free("Sweetness", "Less sweet", "Extra lemon")], "blood-orange-soda": [ice, add(["Orange slice", 0])],
  },
  kumo: {
    "tonkotsu-classic": [leaveOut("chashu", "egg", "spring onion", "nori"), spice], "red-miso": [leaveOut("shiitake", "egg", "ginger", "spring onion"), spice],
    "shoyu-udon": [leaveOut("narutomaki", "spring onion", "nori"), spice], "tantanmen": [leaveOut("minced pork", "egg", "sesame"), spice],
    "spicy-greens-ramen": [leaveOut("pak choi"), spice],
    "pork-gyoza": [leaveOut("black vinegar"), add(["Chilli oil", 50])], "smashed-cucumber": [leaveOut("garlic", "sesame"), spice],
    "edamame": [leaveOut("salt"), add(["Chilli garlic", 80])], "chicken-karaage": [leaveOut("lemon"), add(["Japanese mayo", 60])],
    "takoyaki": [leaveOut("bonito flakes", "sauce")], "pork-belly-bao": [leaveOut("lettuce"), spice],
    "matcha-cheesecake": [add(["Whipped cream", 80])], "mochi-trio": [add(["Matcha sauce", 80])],
    "yuzu-soda": [ice], "iced-matcha-latte": [ice, free("Sweetness", "No sugar", "Extra sweet"), free("Milk", "Oat milk", "Soy milk")],
  },
};

/** Adds each missing group, so running it again changes nothing and owners' own groups are left alone. */
async function addCustomisations(db: Db) {
  for (const [tenant, dishes] of Object.entries(custom))
    for (const [slug, groups] of Object.entries(dishes)) {
      const [item] = await db.query<{ id: string; tenantId: string }>(
        `select i.id, i.tenant_id as "tenantId" from menu_items i join tenants t on t.id=i.tenant_id where t.slug=$1 and i.slug=$2`, [tenant, slug]);
      if (!item) continue;
      for (const [g, [name, min, max, options]] of groups.entries()) {
        if ((await db.query("select 1 from add_on_groups where item_id=$1 and name=$2", [item.id, name])).length) continue;
        const [group] = await db.query<{ id: string }>(
          "insert into add_on_groups (tenant_id, item_id, name, min_select, max_select, sort) values ($1,$2,$3,$4,$5,$6) returning id",
          [item.tenantId, item.id, name, min, max, 10 + g]);
        for (const [o, [label, price, layer]] of options.entries())
          await db.query("insert into add_ons (tenant_id, group_id, name, price, layer, sort) values ($1,$2,$3,$4,$5,$6)",
            [item.tenantId, group.id, label, price, layer, o]);
      }
    }
}

export async function addDemoMenu(db: Db) {
  const [forno] = await db.query<{ id: string }>("select id from tenants where slug='forno'");
  if (forno) await addMenu(db, forno.id, fornoCategories, fornoMore, fornoItems.length);
  const [kumo] = await db.query<{ id: string }>("select id from tenants where slug='kumo'");
  if (kumo) await addMenu(db, kumo.id, kumoCategories, kumoMore, kumoItems.length);
  await addCustomisations(db);
  await addDemoPhotos(db);
  await db.query("update reviews set published=false where author like 'Sample guest %'");
}

const bowlSizes: [string, number][] = [["Regular", 0], ["Large", 300]];
const bowlExtras: Group = ["Extras", 0, 4, [["Ajitama egg", 180, "top:egg"], ["Extra chashu", 320, "top:chashu"], ["Nori", 80, "top:nori"], ["Spring onion", 60, "top:scallion"]]];
const kumoItems: SeedItem[] = [
  { cat: "Ramen", name: "Build your bowl", desc: "Pick noodles, broth and toppings and watch the bowl fill.", price: 1050, art: "ramen", builder: true, prep: 14, sizes: bowlSizes,
    flags: ["featured"], allergens: ["gluten", "soy"], groups: [
      ["Noodles", 1, 1, [["Ramen", 0, "noodle:ramen"], ["Udon", 50, "noodle:udon"]]],
      ["Broth", 1, 1, [["Tonkotsu", 200, "broth:tonkotsu"], ["Red miso", 100, "broth:miso"], ["Shoyu", 0, "broth:shoyu"], ["Shio", 0, "broth:shio"]]],
      ["Toppings", 0, 6, [["Chashu", 320, "top:chashu"], ["Ajitama egg", 180, "top:egg"], ["Shiitake", 160, "top:mushroom"], ["Spring onion", 60, "top:scallion"],
        ["Nori", 80, "top:nori"], ["Narutomaki", 100, "top:naruto"], ["Pickled ginger", 60, "top:ginger"]]],
    ] },
  { cat: "Ramen", name: "Tonkotsu classic", desc: "Eighteen-hour pork broth, chashu, egg and spring onion.", price: 1650, art: "ramen|noodle:ramen|broth:tonkotsu|top:chashu|top:egg|top:scallion|top:nori", prep: 12, sizes: bowlSizes, groups: [bowlExtras], flags: ["popular", "featured", "chef"], allergens: ["gluten", "soy", "egg"] },
  { cat: "Ramen", name: "Red miso", desc: "Deep miso broth with shiitake and pickled ginger.", price: 1550, art: "ramen|noodle:ramen|broth:miso|top:mushroom|top:egg|top:ginger|top:scallion", prep: 12, sizes: bowlSizes, groups: [bowlExtras], flags: ["popular"], allergens: ["gluten", "soy", "egg"] },
  { cat: "Ramen", name: "Shoyu udon", desc: "Clear soy broth, thick udon and narutomaki.", price: 1400, art: "ramen|noodle:udon|broth:shoyu|top:naruto|top:scallion|top:nori", prep: 10, sizes: bowlSizes, groups: [bowlExtras], flags: ["chef"], allergens: ["gluten", "soy", "fish"], discount: 10 },
  { cat: "Small plates", name: "Pork gyoza", desc: "Five pan-fried dumplings with black vinegar.", price: 750, art: "gyoza", prep: 9, flags: ["popular", "featured"], allergens: ["gluten", "soy"] },
  { cat: "Small plates", name: "Smashed cucumber", desc: "Sesame, garlic and rice vinegar.", price: 550, art: "salad|top:cucumber|top:scallion", prep: 4, diet: ["vegan"], allergens: ["sesame"] },
  { cat: "Sweets", name: "Matcha cheesecake", desc: "Baked, with a black sesame base.", price: 700, art: "dessert|#8fa05a", prep: 3, allergens: ["milk", "egg", "gluten", "sesame"] },
  { cat: "Drinks", name: "Yuzu soda", desc: "Sharp and floral.", price: 500, art: "drink|#e4cf58", prep: 2, diet: ["vegan"] },
];

const kumoMore: SeedItem[] = [
  { cat: "Ramen", name: "Tantanmen", desc: "Creamy sesame and chilli broth with minced pork and egg.", price: 1550, art: "ramen", prep: 13, sizes: bowlSizes, groups: [bowlExtras], flags: ["popular"], allergens: ["gluten", "soy", "egg", "sesame"] },
  { cat: "Ramen", name: "Spicy greens ramen", desc: "Chilli broth with pak choi and fresh noodles.", price: 1400, art: "ramen", prep: 12, sizes: bowlSizes, groups: [bowlExtras], allergens: ["gluten", "soy"] },
  { cat: "Small plates", name: "Edamame", desc: "Steamed soy beans with sea salt.", price: 450, art: "plate", prep: 4, diet: ["vegan"], allergens: ["soy"] },
  { cat: "Small plates", name: "Chicken karaage", desc: "Japanese fried chicken with lemon.", price: 850, art: "plate", prep: 10, flags: ["popular"], allergens: ["gluten", "soy"] },
  { cat: "Small plates", name: "Takoyaki", desc: "Octopus dumplings with sauce and bonito flakes.", price: 750, art: "plate", prep: 10, allergens: ["gluten", "egg", "fish", "molluscs"] },
  { cat: "Small plates", name: "Pork belly bao", desc: "Braised pork belly and lettuce in a steamed bun.", price: 800, art: "plate", prep: 9, allergens: ["gluten", "soy"] },
  { cat: "Sweets", name: "Mochi trio", desc: "Three soft rice cakes.", price: 650, art: "plate", prep: 3, diet: ["vegetarian"] },
  { cat: "Drinks", name: "Iced matcha latte", desc: "Whisked matcha over cold milk and ice.", price: 550, art: "plate", prep: 3, diet: ["vegetarian"], allergens: ["milk"] },
];
const kumoCategories: [string, string][] = [["Ramen", "broth"], ["Small plates", "fry"], ["Sweets", "cold"], ["Drinks", "bar"]];

const span = (open: string, close: string) => [{ open, close }];
const week = [...Array(4).fill(span("12:00", "22:00")), span("12:00", "23:30"), span("12:00", "23:30"), span("13:00", "21:00")];

export async function seed(db: Db) {
  const password = process.env.SEED_ADMIN_PASSWORD || "local-demo-pass";
  const forno = await createTenant(db, { slug: "forno", name: "Forno Nove", domains: ["forno.localhost"], ownerEmail: "owner@forno.test", ownerName: "Forno Owner", password, tables: 8 });
  const kumo = await createTenant(db, { slug: "kumo", name: "Kumo Bowl House", domains: ["kumo.localhost"], ownerEmail: "owner@kumo.test", ownerName: "Kumo Owner", password, tables: 6 });
  await addStaff(db, forno, "kitchen@forno.test", "Forno Kitchen", "kitchen", password);

  const settings = (id: string, s: Record<string, unknown>) =>
    db.query(
      `update restaurant_settings set tagline=$2, story=$3, chef_note=$4, address=$5, phone=$6, email=$7, tax_bps=$8, service_bps=$9,
        delivery_fee=$10, delivery_enabled=$11, schedule=$12, theme=$13, timezone=$14, last_order_minutes=15 where tenant_id=$1`,
      [id, s.tagline, s.story, s.chefNote, s.address, s.phone, s.email, s.tax, s.service, s.fee, s.delivery, JSON.stringify(week), JSON.stringify(s.theme), Intl.DateTimeFormat().resolvedOptions().timeZone]);

  await settings(forno, {
    tagline: "Wood-fired, slow-proved, eaten hot.",
    story: "Forno Nove began with one oven and a dough that refuses to be rushed. We prove it for seventy-two hours, stretch it by hand and bake it in ninety seconds. The room is small, the fire is loud and the table is yours for as long as you like.",
    chefNote: "Order the Diavola and do not skip the chilli honey. It is the pizza we eat after closing.",
    address: "9 Sample Street, Demo City", phone: "+1 555 010 0909", email: "ciao@forno.test",
    tax: 800, service: 500, fee: 390, delivery: true,
    theme: { bg: "#14110f", surface: "#1f1a17", ink: "#f6efe6", muted: "#b3a598", line: "#372e28", accent: "#e2542c", accentInk: "#ffffff", display: "fraunces", radius: "10px" },
  });
  await settings(kumo, {
    tagline: "A quiet counter and a very loud broth.",
    story: "Kumo means cloud: the one that rises off every bowl. We simmer overnight, cut noodles each morning and serve at a long pale counter where lunch can take ten minutes or an hour.",
    chefNote: "Stir the miso from the bottom before your first spoonful.",
    address: "24 Example Lane, Demo City", phone: "+1 555 010 2424", email: "hello@kumo.test",
    tax: 800, service: 0, fee: 0, delivery: false,
    theme: { bg: "#f1f0f2", surface: "#ffffff", ink: "#18202f", muted: "#646b7a", line: "#dfdee3", accent: "#2b3f8f", accentInk: "#ffffff", display: "bricolage", radius: "20px" },
  });

  await addMenu(db, forno, fornoCategories, [...fornoItems, ...fornoMore]);
  await addMenu(db, kumo, kumoCategories, [...kumoItems, ...kumoMore]);

  await db.query("insert into promotions (tenant_id, code, title, kind, value, min_subtotal, banner) values ($1,'FIRSTFIRE','15% off orders over $30','percent',15,3000,true)", [forno]);
  await db.query(
    `insert into promotions (tenant_id, code, title, kind, item_id, banner) select tenant_id, 'GYOZA2', 'Buy one gyoza, get one free', 'bogo', id, true
     from menu_items where tenant_id=$1 and slug='pork-gyoza'`, [kumo]);

  // Placeholder reviews for the demo tenants only, left unpublished so visitors never see them. Real tenants start with none.
  for (const tenant of [forno, kumo])
    for (const [author, body] of [["Sample guest A", "This is placeholder review text that shows how guest feedback appears."],
      ["Sample guest B", "Replace these demo entries with real, permitted reviews before launch."],
      ["Sample guest C", "Ratings and quotes here are illustrative only."]])
      await db.query("insert into reviews (tenant_id, author, rating, body, published) values ($1,$2,5,$3,false)", [tenant, author, body]);

  await addCustomisations(db);
  await addDemoPhotos(db);
  await setCourses(db);
  await db.query("update restaurant_settings set meal_deal_percent=10, loyalty_every=8, points_per_unit=1");
}

/** The same sorting the migration applies to an existing menu. */
const setCourses = (db: Db) => db.query(`update menu_categories set course = case
  when station = 'bar' then 'drink' when lower(name) in ('fries','sides','salads','small plates') then 'side'
  when lower(name) in ('desserts','sweets') then 'dessert' else 'main' end`);
