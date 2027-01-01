import { describe, expect, it } from "vitest";
import { burgerParts } from "@/components/art/burger";
import { plateImage, type PlateKind } from "@/components/art/Plate";
import { recipeFor, recipes } from "@/components/art/recipes";

const make = (name: string, choices: string[] = [], layers: string[] = [], art = "plate") => recipeFor({ name, art, layers, choices });

describe("preparing recipes", () => {
  it("only uses ingredients that have a picture", () => {
    const every = Object.keys(recipes).map((name) => make(name, ["Extra cheese", "Ketchup", "Garlic mayo", "Fried egg", "Guacamole", "Sour cream", "Cheese sauce", "Honey garlic", "Avocado", "Tomato dip", "Extra burrata", "Rocket", "Espresso shot on the side", "Chilli oil", "Japanese mayo", "Whipped cream", "Matcha sauce", "Chilli garlic"]));
    for (const { kind, layers, stacked } of every)
      for (const layer of layers)
        if (stacked) expect([...burgerParts, "white", "brown"], layer).toContain(layer.slice(4));
        else expect(plateImage(kind as PlateKind, layer), `${kind} ${layer}`).toBeTruthy();
  });
  it("follows what the guest asked for", () => {
    expect(make("Classic beef burger", ["No onion", "Fried egg"]).layers).toEqual(["add:lettuce", "add:tomato", "add:patty", "add:egg", "add:mayo"]);
    expect(make("Crispy wings platter", ["Smoky barbecue"]).layers).toEqual(["main:wings-bbq", "side:dip-ranch", "side:dip-ketchup"]);
    expect(make("Margherita", [], ["crust:thin"], "pizza|sauce:tomato|cheese:mozzarella|top:basil").layers).toEqual(["crust:thin", "sauce:tomato", "cheese:mozzarella", "top:basil"]);
  });
  it("covers drinks, desserts and small plates", () => {
    expect(make("Sicilian lemonade", ["No ice"]).layers).toEqual(["pour:pour-lemonade", "top:lemon-slice", "top:mint"]);
    expect(make("Burrata and tomato", ["Rocket", "No basil oil"]).layers).toEqual(["main:rocket", "main:heirloom-tomato", "top:burrata", "top:basil"]);
  });
  it("leaves a dish it doesn't know as its photo", () => {
    expect(make("Chef's surprise", [], [], "dessert").layers).toEqual([]);
  });
});
