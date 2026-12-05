import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { platformQuery, withTenant } from "@/db/client";
import { signIn, staffFromToken } from "@/modules/auth";
import { clock } from "@/lib/clock";
import { getAnalytics } from "@/modules/business";
import { isOpenAt, nextOpening, slotsOn, summarise, zoned, type Schedule } from "@/modules/hours";
import { createReservation, getAvailability, peakGuests, setReservationStatus } from "@/modules/reservations";
import { getMenu } from "@/modules/menu";
import { canTransition } from "@/modules/order-state";
import { cancelByCustomer, changeStatus, createOrder, getTrackedOrder, listOrders, quoteOrder } from "@/modules/orders";
import { discountFor } from "@/modules/pricing";
import { listTables, resolveQr, updateTable } from "@/modules/tables";
import { addMember, changeOwnPassword, changeRole, createResetLink, listStaff, removeMember, requestReset, setPasswordWithToken } from "@/modules/staff";
import { resolveTenant } from "@/modules/tenancy";
import type { Actor } from "@/modules/staff";
import type { CartLine, MenuItem, PricedLine } from "@/modules/types";

let forno = "";
let kumo = "";
let margherita: MenuItem;
let owner = { userId: "", role: "owner" as const };
const key = () => crypto.randomUUID();

const line = (item: MenuItem, size = 1, quantity = 1): CartLine => ({
  itemId: item.id,
  variantId: item.variants[size]?.id,
  addOnIds: item.groups.filter((g) => g.min > 0).map((g) => g.options[0].id),
  quantity,
});

async function tableContext(tenant: string, index = 0) {
  const table = (await listTables(tenant))[index];
  return (await resolveQr(tenant, table.token))!;
}

// Wednesday 14:00 UTC: the demo restaurants are open (12:00 - 22:00, last orders 21:45).
const openTime = new Date("2027-03-10T14:00:00Z");
const at = (iso: string) => { clock.now = () => new Date(iso); };

beforeEach(() => { clock.now = () => openTime; });
beforeAll(async () => {
  clock.now = () => openTime;
  forno = (await resolveTenant("forno.localhost:3000"))!.id;
  kumo = (await resolveTenant("kumo.localhost"))!.id;
  for (const tenant of [forno, kumo]) await withTenant(tenant, (db) => db.query("update restaurant_settings set timezone='UTC'"));
  margherita = (await getMenu(forno)).items.find((i) => i.name === "Margherita")!;
  const token = await signIn(forno, "owner@forno.test", "local-demo-pass");
  owner = { userId: (await staffFromToken(forno, token))!.userId, role: "owner" };
});

describe("tenant isolation", () => {
  it("shows each tenant only its own menu", async () => {
    const [a, b] = await Promise.all([getMenu(forno), getMenu(kumo)]);
    expect(a.items.some((i) => i.name === "Margherita")).toBe(true);
    expect(b.items.some((i) => i.name === "Margherita")).toBe(false);
  });
  it("blocks cross-tenant reads and writes in the database itself", async () => {
    const stolen = await withTenant(kumo, (db) => db.query("select id from menu_items where id=$1", [margherita.id]));
    expect(stolen).toHaveLength(0);
    await expect(withTenant(kumo, (db) => db.query(
      "insert into menu_categories (tenant_id, name) values ($1,'intruder')", [forno]))).rejects.toThrow(/row-level security/);
    await expect(withTenant(forno, (db) => db.query("select * from users"))).rejects.toThrow(/permission denied/);
  });
  it("does not accept another tenant's session, QR code or items", async () => {
    const token = await signIn(forno, "owner@forno.test", "local-demo-pass");
    expect(await staffFromToken(kumo, token)).toBeNull();
    const [table] = await listTables(forno);
    expect(await resolveQr(kumo, table.token)).toBeNull();
    await expect(quoteOrder(kumo, { type: "takeaway", lines: [line(margherita)] })).rejects.toThrow(/no longer on the menu/);
  });
  it("rejects unknown hosts and wrong passwords", async () => {
    expect(await resolveTenant("evil.example")).toBeNull();
    await expect(signIn(forno, "owner@forno.test", "wrong")).rejects.toThrow(/incorrect/);
    await expect(signIn(kumo, "owner@forno.test", "local-demo-pass")).rejects.toThrow(/incorrect/);
  });
});

describe("pricing", () => {
  it("computes size, service charge and tax on the server", async () => {
    const q = await quoteOrder(forno, { type: "dine_in", lines: [line(margherita, 2, 2)] });
    expect(q.totals).toMatchObject({ subtotal: 3300, discount: 0, serviceCharge: 165, tax: 277, total: 3742 });
  });
  it("applies a promo only above its minimum", async () => {
    await expect(quoteOrder(forno, { type: "takeaway", lines: [line(margherita)], promoCode: "firstfire" })).rejects.toThrow(/minimum/);
    const q = await quoteOrder(forno, { type: "takeaway", lines: [line(margherita, 1, 3)], promoCode: "firstfire" });
    expect(q.totals.discount).toBe(540);
  });
  it("enforces required and maximum selections", async () => {
    await expect(quoteOrder(forno, { type: "takeaway", lines: [{ ...line(margherita), addOnIds: [] }] })).rejects.toThrow(/Crust/);
    const crust = margherita.groups[0].options;
    await expect(quoteOrder(forno, { type: "takeaway", lines: [{ ...line(margherita), addOnIds: [crust[0].id, crust[1].id] }] })).rejects.toThrow(/at most 1/);
  });
  it("gives every second unit free for buy-one-get-one", () => {
    const lines = [{ itemId: "a", quantity: 5, unitPrice: 700, lineTotal: 3500 }] as PricedLine[];
    expect(discountFor(lines, 3500, { code: "X", title: "", kind: "bogo", value: 0, itemId: "a", minSubtotal: 0 })).toBe(1400);
  });
});

describe("orders", () => {
  it("creates one order for a repeated submission", async () => {
    const table = await tableContext(forno);
    const input = { type: "dine_in" as const, lines: [line(margherita)], idempotencyKey: key() };
    const [a, b] = await Promise.all([createOrder(forno, input, table), createOrder(forno, input, table)]);
    expect(a.number).toBe(b.number);
    expect([a.duplicate, b.duplicate].sort()).toEqual([false, true]);
    const tracked = await getTrackedOrder(forno, a.trackingToken);
    expect(tracked).toMatchObject({ status: "pending", tableNumber: 1 });
    expect(tracked.items[0].modifiers).toEqual(["Classic"]);
  });
  it("requires a live table QR for dine-in", async () => {
    const input = { type: "dine_in" as const, lines: [line(margherita)], idempotencyKey: key() };
    await expect(createOrder(forno, input, null)).rejects.toThrow(/Scan the QR/);
    const table = (await listTables(forno))[1];
    const context = (await resolveQr(forno, table.token))!;
    await updateTable(forno, owner.userId, table.id, "rotate");
    expect(await resolveQr(forno, table.token)).toBeNull();
    await expect(createOrder(forno, input, context)).rejects.toThrow(/no longer active/);
  });
  it("follows the state machine and records history", async () => {
    const created = await createOrder(forno, { type: "takeaway", lines: [line(margherita)], idempotencyKey: key(), customerName: "Test", customerPhone: "5550100" }, null);
    const id = (await listOrders(forno)).find((o) => o.number === created.number)!.id;
    await expect(changeStatus(forno, owner, id, { status: "ready" })).rejects.toThrow(/can't be moved/);
    await expect(changeStatus(forno, { ...owner, role: "kitchen" }, id, { status: "confirmed" })).rejects.toThrow(/can't be moved/);
    await expect(changeStatus(forno, owner, id, { status: "rejected" })).rejects.toThrow(/reason/);
    await expect(changeStatus(kumo, owner, id, { status: "confirmed" })).rejects.toThrow(/not found/);
    await changeStatus(forno, owner, id, { status: "confirmed", estimatedMinutes: 20 });
    await expect(cancelByCustomer(forno, created.trackingToken)).rejects.toThrow(/already started/);
    await changeStatus(forno, { ...owner, role: "kitchen" }, id, { status: "preparing" });
    const tracked = await getTrackedOrder(forno, created.trackingToken);
    expect(tracked.history.map((h) => h.status)).toEqual(["pending", "confirmed", "preparing"]);
    expect(tracked.estimatedMinutes).toBe(20);
    expect((await getAnalytics(forno, 7)).orders).toBe(1);
  });
  it("only allows terminal states to stay terminal", () => {
    expect(canTransition("completed", "pending", "owner")).toBe(false);
    expect(canTransition("cancelled", "confirmed", "owner")).toBe(false);
  });
});

describe("opening hours", () => {
  const week: Schedule = [[{ open: "18:00", close: "02:00" }], [], [{ open: "12:00", close: "15:00" }, { open: "18:00", close: "22:00" }], [], [], [], []];
  const config = { schedule: week, closedDates: ["2027-03-17"] };

  it("handles split days, past-midnight service, last orders and closed dates", () => {
    // 2027-03-08 is a Monday.
    expect(isOpenAt(config, "2027-03-09", 60)).toBe(true); // Monday's service at 01:00 on Tuesday
    expect(isOpenAt(config, "2027-03-09", 120)).toBe(false);
    expect(isOpenAt(config, "2027-03-10", 16 * 60)).toBe(false);
    expect(isOpenAt(config, "2027-03-10", 21 * 60 + 50, 15)).toBe(false);
    expect(isOpenAt(config, "2027-03-17", 13 * 60)).toBe(false);
    expect(nextOpening(config, "2027-03-10", 16 * 60)).toEqual({ date: "2027-03-10", time: "18:00" });
    expect(slotsOn(config, "2027-03-09", 60, 0)).toEqual(["00:00", "01:00"]);
    expect(summarise(week)[1]).toEqual({ day: "Tuesday", open: "Closed" });
    expect(zoned(new Date("2027-03-10T23:30:00Z"), "Asia/Karachi")).toMatchObject({ date: "2027-03-11", time: "04:30" });
  });

  it("refuses orders outside hours and says when the restaurant opens", async () => {
    const input = { type: "takeaway" as const, lines: [line(margherita)] };
    at("2027-03-10T09:00:00Z");
    await expect(quoteOrder(forno, input)).rejects.toThrow(/Opens today at 12:00/);
    await expect(createOrder(forno, { ...input, idempotencyKey: key(), customerName: "Test", customerPhone: "5550100" }, null)).rejects.toThrow(/not taking orders/);
    at("2027-03-10T21:50:00Z");
    await expect(quoteOrder(forno, input)).rejects.toThrow(/Opens Thursday at 12:00/);
  });
});

describe("reservations", () => {
  const base = { name: "Test", phone: "5550100", date: "2027-03-12", guests: 2 };
  const free = async (time: string, guests = 2) => (await getAvailability(forno, base.date, guests)).slots.find((s) => s.time === time)?.available;

  it("counts peak overlap, not every booking in the window", () => {
    const bookings = [{ start: 0, guests: 4 }, { start: 90, guests: 4 }];
    expect(peakGuests(bookings, 60, 90)).toBe(4);
    expect(peakGuests(bookings, 30, 90)).toBe(4);
    expect(peakGuests([...bookings, { start: 60, guests: 3 }], 45, 90)).toBe(7);
  });

  it("rejects times that are past, closed or not on a slot", async () => {
    await expect(createReservation(forno, { ...base, date: "2027-03-09", time: "19:00" })).rejects.toThrow(/don't take bookings/);
    await expect(createReservation(forno, { ...base, time: "11:00" })).rejects.toThrow(/don't take bookings/);
    await expect(createReservation(forno, { ...base, time: "19:10" })).rejects.toThrow(/don't take bookings/);
    await expect(createReservation(forno, { ...base, time: "19:00", guests: 13 })).rejects.toThrow(/please call/);
  });

  it("stops at seat capacity, frees seats on decline and never revives a booking", async () => {
    await withTenant(forno, (db) => db.query("update restaurant_settings set seat_capacity=10"));
    const first = await createReservation(forno, { ...base, time: "19:00", guests: 6 });
    const results = await Promise.allSettled([createReservation(forno, { ...base, time: "19:30", guests: 4 }), createReservation(forno, { ...base, time: "20:00", guests: 4 })]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await free("19:30")).toBe(false);
    expect(await free("17:30")).toBe(true); // ends exactly when the first sitting starts
    await setReservationStatus(forno, owner.userId, first.id, "declined");
    expect(await free("19:00", 6)).toBe(true);
    await expect(setReservationStatus(forno, owner.userId, first.id, "confirmed")).rejects.toThrow(/already been dealt with/);
    expect(await platformQuery("select 1 from reservations where tenant_id=$1", [kumo])).toHaveLength(0);
  });
});

describe("staff and passwords", () => {
  const manager = { userId: "", role: "manager" as const };
  const pw = "a-long-test-password";
  const add = async (email: string, role: "owner" | "manager" | "staff" | "kitchen", actor: Actor = owner) =>
    addMember(forno, actor, { email, name: "Test person", role });

  it("invites with a single-use link that lets them choose a password", async () => {
    const { id, token } = await add("manager@forno.test", "manager");
    manager.userId = id;
    await expect(signIn(forno, "manager@forno.test", pw)).rejects.toThrow(/incorrect/);
    await expect(setPasswordWithToken(kumo, token, pw)).rejects.toThrow(/expired or was already used/);
    await setPasswordWithToken(forno, token, pw);
    await expect(setPasswordWithToken(forno, token, "another-long-password")).rejects.toThrow(/expired or was already used/);
    expect(await staffFromToken(forno, await signIn(forno, "manager@forno.test", pw))).toMatchObject({ role: "manager" });
  });

  it("limits what a manager can do and protects your own access", async () => {
    await expect(add("boss@forno.test", "owner", manager)).rejects.toThrow(/can't create/);
    await expect(changeRole(forno, manager, owner.userId, "staff")).rejects.toThrow(/can't manage/);
    await expect(removeMember(forno, owner, owner.userId)).rejects.toThrow(/your own access/);
    const { id } = await add("floor@forno.test", "staff", manager);
    await expect(changeRole(forno, manager, id, "manager")).rejects.toThrow(/can't grant/);
    await changeRole(forno, manager, id, "kitchen");
    expect((await listStaff(forno)).find((m) => m.id === id)).toMatchObject({ role: "kitchen", pending: true });
    await expect(changeRole(kumo, owner, id, "staff")).rejects.toThrow(/role doesn't allow/);
  });

  it("never lets one restaurant take over another's account", async () => {
    await expect(add("owner@kumo.test", "staff")).rejects.toThrow(/already has an account/);
    const { id, token } = await add("shared@forno.test", "staff");
    // The operator later gives the same person access to the second restaurant.
    await platformQuery("insert into memberships (user_id, tenant_id, role) values ($1,$2,'staff')", [id, kumo]);
    await expect(setPasswordWithToken(forno, token, pw)).rejects.toThrow(/expired or was already used/);
    await expect(createResetLink(forno, owner, id)).rejects.toThrow(/another restaurant/);
  });

  it("emails a self-service link only to members, and ends old sessions", async () => {
    const links: string[] = [];
    const linkFor = (t: string) => (links.push(t), t);
    await requestReset(forno, "nobody@forno.test", linkFor);
    await requestReset(forno, "owner@kumo.test", linkFor);
    expect(links).toHaveLength(0);
    const session = await signIn(forno, "manager@forno.test", pw);
    await requestReset(forno, "MANAGER@forno.test", linkFor);
    await setPasswordWithToken(forno, links[0], "second-long-password");
    expect(await staffFromToken(forno, session)).toBeNull();
    await expect(changeOwnPassword(forno, manager.userId, pw, "third-long-password")).rejects.toThrow(/current password/);
    await changeOwnPassword(forno, manager.userId, "second-long-password", "third-long-password");
    await signIn(forno, "manager@forno.test", "third-long-password");
  });

  it("rejects expired links and removes access immediately", async () => {
    const { id, token } = await add("gone@forno.test", "staff");
    await platformQuery("update password_tokens set expires_at = now() - interval '1 minute' where user_id=$1", [id]);
    await expect(setPasswordWithToken(forno, token, pw)).rejects.toThrow(/expired/);
    const fresh = await createResetLink(forno, owner, id);
    await setPasswordWithToken(forno, fresh.token, pw);
    const session = await signIn(forno, "gone@forno.test", pw);
    await removeMember(forno, owner, id);
    expect(await staffFromToken(forno, session)).toBeNull();
    expect(await platformQuery("select 1 from users where id=$1", [id])).toHaveLength(0);
  });
});
