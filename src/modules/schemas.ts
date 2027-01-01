import { z } from "zod";

const uuid = z.uuid();
const text = (max: number) => z.string().trim().max(max);

export const cartLine = z.object({
  itemId: uuid,
  variantId: uuid.nullish(),
  addOnIds: z.array(uuid).max(40),
  quantity: z.number().int().min(1).max(50),
  notes: text(200).optional(),
});
export const orderType = z.enum(["dine_in", "takeaway", "delivery"]);
export const quoteInput = z.object({ type: orderType, lines: z.array(cartLine).min(1).max(40), promoCode: text(30).optional(), usePoints: z.boolean().optional() });
export const paymentMethod = z.enum(["cash", "card", "online"]);
export const orderInput = quoteInput.extend({
  paymentMethod: paymentMethod.default("cash"),
  idempotencyKey: z.string().min(16).max(64),
  customerName: text(80).optional(),
  customerPhone: text(30).optional(),
  deliveryAddress: text(300).optional(),
  notes: text(300).optional(),
});
export const orderStatus = z.enum(["pending", "confirmed", "preparing", "ready", "served", "completed", "rejected", "cancelled"]);
export const statusChange = z.object({
  status: orderStatus,
  reason: text(200).optional(),
  estimatedMinutes: z.number().int().min(1).max(240).optional(),
});
export const reservationInput = z.object({
  name: text(80).min(1),
  phone: text(30).min(5),
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  guests: z.number().int().min(1).max(30),
  note: text(300).optional(),
});
export const loginInput = z.object({ email: z.email().max(120), password: z.string().min(1).max(200) });

export const newPassword = z.string().min(10, "Use at least 10 characters").max(200);
const role = z.enum(["owner", "manager", "staff", "kitchen"]);
const email = z.email().max(120).transform((e) => e.toLowerCase());
export const staffInput = z.object({ email, name: text(80).min(1), role });
export const roleInput = z.object({ role });
export const forgotInput = z.object({ email });
export const setPasswordInput = z.object({ token: z.string().min(20).max(100), password: newPassword });
export const changePasswordInput = z.object({ current: z.string().min(1).max(200), password: newPassword });

const person = { name: text(80).min(1), phone: text(30).optional() };
export const signUpInput = z.object({ ...person, email, password: newPassword });
export const profileInput = z.object(person);
export const confirmInput = z.object({ token: z.string().min(20).max(100) });
export const serviceInput = z.object({ kind: z.enum(["waiter", "bill"]), note: text(120).optional() });
export const reviewInput = z.object({ rating: z.number().int().min(1).max(5), body: text(600).min(2), author: text(40).optional() });

/** An uploaded image, or a bundled demo photo. Never an external address. */
const imagePath = z.string().regex(/^\/(api\/uploads|demo)\/[\w./-]+$/);

const money = z.number().int().min(0).max(10_000_000);
export const itemInput = z.object({
  categoryId: uuid,
  name: text(80).min(1),
  description: text(400),
  price: money,
  discountPercent: z.number().int().min(0).max(90),
  art: text(200),
  images: z.array(imagePath).max(6),
  ingredients: z.array(text(40)).max(30),
  allergens: z.array(text(40)).max(20),
  diet: z.array(text(30)).max(10),
  prepMinutes: z.number().int().min(1).max(240).nullable(),
  available: z.boolean(),
  featured: z.boolean(),
  popular: z.boolean(),
  chefPick: z.boolean(),
  builder: z.boolean(),
  variants: z.array(z.object({ name: text(40).min(1), priceDelta: z.number().int().min(-100_000).max(100_000), isDefault: z.boolean() })).max(8),
  groups: z.array(
    z.object({
      name: text(40).min(1),
      min: z.number().int().min(0).max(20),
      max: z.number().int().min(1).max(20),
      options: z.array(z.object({ name: text(60).min(1), price: money, layer: text(60).nullable(), available: z.boolean() })).min(1).max(30),
    }).refine((g) => g.min <= g.max && g.min <= g.options.length, "Minimum selection is larger than allowed"),
  ).max(8),
});
export type ItemInput = z.infer<typeof itemInput>;

export const promoInput = z.object({
  code: text(30).min(3).regex(/^[A-Za-z0-9]+$/).transform((s) => s.toUpperCase()),
  title: text(80).min(1),
  kind: z.enum(["percent", "fixed", "bogo"]),
  value: money,
  itemId: uuid.nullable(),
  minSubtotal: money,
  endsAt: z.iso.date().nullable(),
  banner: z.boolean(),
})
  .refine((p) => p.kind !== "percent" || (p.value >= 1 && p.value <= 100), "Percentage must be 1-100")
  .refine((p) => p.kind !== "bogo" || p.itemId, "Choose the item for buy-one-get-one");

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM");
const daySchedule = z.array(z.object({ open: clockTime, close: clockTime })).max(3).refine((day) => {
  const spans = day.map((i) => [i.open, i.close <= i.open ? "99:99" : i.close]).sort();
  return spans.every(([start], n) => n === 0 || start >= spans[n - 1][1]);
}, "Opening periods on the same day must not overlap");

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const settingsInput = z.object({
  name: text(80).min(1), tagline: text(120), story: text(1200), chefNote: text(600),
  address: text(200), phone: text(40), email: text(120),
  currency: z.string().regex(/^[A-Z]{3}$/),
  timezone: text(60).refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz) || tz === "UTC", "Unknown time zone"),
  taxBps: z.number().int().min(0).max(5000),
  serviceBps: z.number().int().min(0).max(5000),
  deliveryFee: money,
  dineInEnabled: z.boolean(), takeawayEnabled: z.boolean(), deliveryEnabled: z.boolean(),
  reservationsEnabled: z.boolean(), orderingPaused: z.boolean(),
  hours: z.array(z.object({ day: text(30), open: text(40) })).max(10),
  socials: z.record(z.string().max(20), z.url({ protocol: /^https?$/ }).max(200)),
  theme: z.object({
    bg: hex, surface: hex, ink: hex, muted: hex, line: hex, accent: hex, accentInk: hex,
    display: z.enum(["fraunces", "bricolage", "inter"]),
    radius: z.enum(["2px", "10px", "20px"]),
  }),
  schedule: z.array(daySchedule).length(7).nullable(),
  closedDates: z.array(z.iso.date()).max(100),
  lastOrderMinutes: z.number().int().min(0).max(180),
  slotMinutes: z.union([z.literal(15), z.literal(30), z.literal(60)]),
  diningMinutes: z.number().int().min(30).max(300),
  seatCapacity: z.number().int().min(1).max(2000).nullable(),
  maxParty: z.number().int().min(1).max(30),
  mealDealPercent: z.number().int().min(0).max(50),
  loyaltyEvery: z.number().int().min(0).max(50),
  loyaltyPercent: z.number().int().min(1).max(100),
  pointsPerUnit: z.number().int().min(0).max(100),
  pointsWorth: z.number().int().min(1).max(100000),
  pointsMin: z.number().int().min(1).max(100000),
  logoUrl: imagePath.nullable(),
  coverUrl: imagePath.nullable(),
});
export const tableInput = z.object({ number: z.number().int().min(1).max(999), seats: z.number().int().min(1).max(40) });
