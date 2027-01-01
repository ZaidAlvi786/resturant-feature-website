import type { Schedule } from "./hours";

export type Role = "owner" | "manager" | "staff" | "kitchen";
export type OrderType = "dine_in" | "takeaway" | "delivery";
export type OrderStatus =
  | "pending" | "confirmed" | "preparing" | "ready" | "served" | "completed" | "rejected" | "cancelled";

export interface Theme {
  bg: string; surface: string; ink: string; muted: string; line: string;
  accent: string; accentInk: string; display: string; radius: string;
}
export interface Settings {
  name: string; tagline: string; story: string; chefNote: string;
  address: string; phone: string; email: string; currency: string; timezone: string;
  taxBps: number; serviceBps: number; deliveryFee: number;
  dineInEnabled: boolean; takeawayEnabled: boolean; deliveryEnabled: boolean;
  reservationsEnabled: boolean; orderingPaused: boolean;
  /** Legacy free text, shown only while no schedule is configured. */
  hours: { day: string; open: string }[];
  schedule: Schedule | null; closedDates: string[]; lastOrderMinutes: number;
  slotMinutes: number; diningMinutes: number; seatCapacity: number | null; maxParty: number;
  /** Percent off a main, side and drink ordered together; 0 is off. */
  mealDealPercent: number;
  /** A reward after this many completed orders (0 is off), worth `loyaltyPercent` off. */
  loyaltyEvery: number; loyaltyPercent: number;
  /** Points per 1 spent (0 is off), what 100 points are worth in minor units, and the fewest that can be spent. */
  pointsPerUnit: number; pointsWorth: number; pointsMin: number;
  socials: Record<string, string>;
  theme: Theme;
  logoUrl: string | null; coverUrl: string | null;
}
export interface Variant { id: string; name: string; priceDelta: number; isDefault: boolean }
export interface AddOn { id: string; name: string; price: number; layer: string | null; available: boolean }
export type PaymentMethod = "cash" | "card" | "online";
export interface AddOnGroup { id: string; name: string; min: number; max: number; options: AddOn[] }
export interface MenuItem {
  id: string; categoryId: string; slug: string; name: string; description: string;
  price: number; discountPercent: number; art: string; images: string[]; builder: boolean;
  ingredients: string[]; allergens: string[]; diet: string[]; prepMinutes: number | null;
  available: boolean; featured: boolean; popular: boolean; chefPick: boolean;
  variants: Variant[]; groups: AddOnGroup[];
}
export type Course = "main" | "side" | "drink" | "dessert";
export interface Category { id: string; name: string; course: Course }
export interface Menu { categories: Category[]; items: MenuItem[] }
export interface CartLine { itemId: string; variantId?: string | null; addOnIds: string[]; quantity: number; notes?: string }
export interface Promo {
  code: string; title: string; kind: "percent" | "fixed" | "bogo"; value: number; itemId: string | null; minSubtotal: number;
}
export interface PricedLine {
  itemId: string; name: string; categoryName: string; variantName: string | null;
  unitPrice: number; quantity: number; lineTotal: number; notes: string | null; course: Course;
  modifiers: { group: string; name: string; price: number }[];
  prepMinutes: number | null;
}
export interface Totals {
  subtotal: number; discount: number; discountLabel: string | null; serviceCharge: number; tax: number; deliveryFee: number; total: number;
}
