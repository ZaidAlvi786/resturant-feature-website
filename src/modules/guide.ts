/** What guests are told about ordering, offers and points. Built from the restaurant's settings, so the guide can't
 *  promise something checkout won't do. Change a rule in the code and change its sentence here. */
import { formatMoney } from "@/lib/money";
import type { Settings } from "./types";

export type GuideId = "order" | "pay" | "track" | "offers" | "points" | "stamps" | "reviews";
export interface GuideSection { id: GuideId; title: string; summary: string; rules: string[] }

export function guideFor(s: Settings, online: boolean): GuideSection[] {
  const money = (minor: number) => formatMoney(minor, s.currency);
  const ways = [s.dineInEnabled && "at your table", s.takeawayEnabled && "for pickup", s.deliveryEnabled && "for delivery"].filter(Boolean);
  const offers = [s.mealDealPercent && `the meal deal (${s.mealDealPercent}% off a main, side and drink)`, s.loyaltyEvery && "a loyalty reward", "a discount code"].filter(Boolean);
  const sections: (GuideSection | false)[] = [
    {
      id: "order", title: "Order your way", summary: `Order ${ways.join(", ")}.`,
      rules: [
        ...(s.dineInEnabled ? ["Eating in: scan the QR code on your table, then order from your phone."] : []),
        "Tap a dish to pick its size and extras or leave something out. “Build your own” lets you stack it yourself.",
        s.takeawayEnabled || s.deliveryEnabled ? `${[s.takeawayEnabled && "Pickup", s.deliveryEnabled && "delivery"].filter(Boolean).join(" and ")} orders need your name and phone number.` : "",
        "Tell us about allergies before you order. Our staff can confirm what is in a dish.",
      ].filter(Boolean),
    },
    {
      id: "pay", title: "Paying", summary: online ? "Cash, card, or online." : "Cash or card.",
      rules: [
        "The total at checkout is the full price, with tax and any extra charges shown line by line.",
        "Pay by cash or card at your table or when you collect your order.",
        ...(online ? ["Or pay securely online when you place the order."] : []),
        ...(s.dineInEnabled ? ["At your table, everything you order in one visit is added to a single bill."] : []),
      ],
    },
    {
      id: "track", title: "Follow your order", summary: "Watch it from the kitchen to your plate.",
      rules: [
        "Your order page updates by itself: accepted, cooking, then ready.",
        "The cooking pictures are an illustration, not a live camera.",
        "You can cancel only while the order is awaiting confirmation and not yet paid. After that, ask a member of staff.",
        "If we can’t take an order, its page tells you why.",
      ],
    },
    {
      id: "offers", title: "Offers and discounts", summary: "One discount per order: we pick your best.",
      rules: [
        `Only one of these applies at a time: ${offers.join(", ")}. The one worth most is used automatically.`,
        ...(s.pointsPerUnit ? ["Reward points are yours, so they come off as well as that discount."] : []),
      ],
    },
    !!s.pointsPerUnit && {
      id: "points", title: "Reward points", summary: `Earn ${s.pointsPerUnit} for every ${money(100)}. 100 points = ${money(s.pointsWorth)} off.`,
      rules: [
        "Sign in before ordering. Orders placed without signing in earn no points, and they can’t be added later.",
        `You earn ${s.pointsPerUnit} point${s.pointsPerUnit > 1 ? "s" : ""} for every ${money(100)} of food after discounts. Tax, service and delivery don’t count.`,
        "Points are added when the order is completed, not when you place it.",
        `Once you have ${s.pointsMin}, tick “Use points” at checkout. 100 points take ${money(s.pointsWorth)} off your food.`,
        "Only as many points as the food costs are used. The rest stay in your account.",
        "Points come back if that order is rejected or cancelled. They can’t be swapped for cash.",
        "Use them when you order. They can’t be applied to a bill afterwards.",
      ],
    },
    !!s.loyaltyEvery && {
      id: "stamps", title: "Loyalty stamps", summary: `${s.loyaltyEvery} completed orders earn ${s.loyaltyPercent}% off.`,
      rules: [
        "Each completed order placed while signed in earns one stamp.",
        `After ${s.loyaltyEvery}, your next order gets ${s.loyaltyPercent}% off the food automatically.`,
        "If another offer is worth more that day, your reward waits for a later order.",
      ],
    },
    {
      id: "reviews", title: "Rate your meal", summary: "Tell us how it was.",
      rules: [
        "After your order is served or collected, a rating form appears on its page. Signed-in guests also find “Rate this order” on their account.",
        "One review per order. It is shown on our website after the restaurant approves it.",
      ],
    },
  ];
  return sections.filter((x): x is GuideSection => !!x);
}
