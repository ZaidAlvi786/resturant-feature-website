import { describe, expect, it } from "vitest";
import { guideFor } from "@/modules/guide";
import type { Settings } from "@/modules/types";

const settings = {
  currency: "USD", dineInEnabled: true, takeawayEnabled: true, deliveryEnabled: false,
  mealDealPercent: 10, loyaltyEvery: 0, loyaltyPercent: 20, pointsPerUnit: 1, pointsWorth: 500, pointsMin: 100,
} as Settings;

describe("guest guide", () => {
  it("only promises what the restaurant has switched on, at its own numbers", () => {
    const on = guideFor(settings, false);
    expect(on.map((s) => s.id)).toEqual(["order", "pay", "track", "offers", "points", "reviews"]);
    expect(on.find((s) => s.id === "points")!.summary).toBe("Earn 1 for every $1.00. 100 points = $5.00 off.");
    const off = JSON.stringify(guideFor({ ...settings, pointsPerUnit: 0, mealDealPercent: 0 }, false));
    expect(off).not.toMatch(/points|meal deal|delivery|online/i);
  });
});
