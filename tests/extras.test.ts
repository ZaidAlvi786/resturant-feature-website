import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "@/db/client";
import { clock } from "@/lib/clock";
import { signIn, staffFromToken } from "@/modules/auth";
import { confirmEmail, customerFromToken, loyaltyFor, resetCustomerPassword, sendConfirmation, signInCustomer, signOutCustomer, signUp } from "@/modules/customers";
import { addReview, allReviews, customerOrders, openRequests, reorderLines, requestService, resolveRequest } from "@/modules/extras";
import { getMenu } from "@/modules/menu";
import { pointsBalance } from "@/modules/points";
import { changeStatus, createOrder, getTrackedOrder, quoteOrder } from "@/modules/orders";
import { listTables } from "@/modules/tables";
import { resolveTenant } from "@/modules/tenancy";
import type { CartLine, MenuItem } from "@/modules/types";

let forno = "";
let kumo = "";
let owner = "";
let main: CartLine, side: CartLine, drink: CartLine;

const toLine = (item: MenuItem): CartLine => ({
  itemId: item.id, variantId: item.variants[0]?.id ?? null, addOnIds: item.groups.flatMap((g) => g.options.slice(0, g.min)).map((o) => o.id), quantity: 1,
});
const order = (lines: CartLine[], account: string | null = null) => createOrder(forno, {
  type: "takeaway", lines, idempotencyKey: crypto.randomUUID(), customerName: "Ada Guest", customerPhone: "5550111",
}, null, account);
async function finish(token: string) {
  const { id } = await getTrackedOrder(forno, token);
  for (const status of ["confirmed", "preparing", "ready", "served", "completed"] as const) await changeStatus(forno, { userId: owner, role: "owner" }, id, { status });
}

beforeAll(async () => {
  clock.now = () => new Date("2027-03-10T14:00:00Z");
  forno = (await resolveTenant("forno.localhost"))!.id;
  kumo = (await resolveTenant("kumo.localhost"))!.id;
  const menu = await getMenu(forno);
  const first = (course: string) => toLine(menu.items.find((i) => i.available && !i.builder && menu.categories.find((c) => c.id === i.categoryId)!.course === course)!);
  [main, side, drink] = [first("main"), first("side"), first("drink")];
  owner = (await staffFromToken(forno, await signIn(forno, "owner@forno.test", "local-demo-pass")))!.userId;
});

const account = async (email: string, tenant = forno) => {
  const token = await signUp(tenant, { name: "Ada Guest", email, password: "a-long-password" });
  return (await customerFromToken(tenant, token))!;
};

describe("customer accounts", () => {
  it("signs up, signs in and out, and stays inside one restaurant", async () => {
    const token = await signUp(forno, { name: "Ada", email: "Ada@Example.com", password: "a-long-password" });
    expect((await customerFromToken(forno, token))?.email).toBe("ada@example.com");
    expect(await customerFromToken(kumo, token)).toBeNull();
    await expect(signUp(forno, { name: "Eve", email: "ada@example.com", password: "a-long-password" })).rejects.toThrow(/already/);
    await expect(signInCustomer(kumo, "ada@example.com", "a-long-password")).rejects.toThrow(/incorrect/);
    await expect(signInCustomer(forno, "ada@example.com", "wrong")).rejects.toThrow(/incorrect/);
    await signOutCustomer(forno, token);
    expect(await customerFromToken(forno, token)).toBeNull();
    expect(await signInCustomer(forno, "ada@example.com", "a-long-password")).toBeTruthy();
  });
  it("lists only that account's own orders, never a guest's with the same phone", async () => {
    await order([main]);
    const me = await account("history@example.com");
    expect(await customerOrders(forno, me.id)).toHaveLength(0);
    await order([main], me.id);
    expect(await customerOrders(forno, me.id)).toHaveLength(1);
  });
});

describe("reward points", () => {
  const spend = (account: string, usePoints = false, lines = [main]) => createOrder(forno, {
    type: "takeaway", lines, usePoints, idempotencyKey: crypto.randomUUID(), customerName: "Ada Guest", customerPhone: "5550111",
  }, null, account);
  it("earns on completed orders, takes money off once, and gives points back on cancellation", async () => {
    await withTenant(forno, (db) => db.query("update restaurant_settings set points_per_unit=10, points_worth=500, points_min=100"));
    const me = await account("points@example.com");
    const balance = () => withTenant(forno, (db) => pointsBalance(db, me.id));
    const big = [{ ...main, quantity: 3 }];
    const first = await spend(me.id, false, big);
    const earned = (await getTrackedOrder(forno, first.trackingToken)).pointsEarned;
    expect(earned).toBeGreaterThanOrEqual(100);
    expect(await balance()).toBe(0);
    await finish(first.trackingToken);
    expect(await balance()).toBe(earned);
    const quote = await quoteOrder(forno, { type: "takeaway", lines: big, usePoints: true }, me.id);
    expect(quote.totals.discountLabel).toMatch(/points$/);
    expect(quote.totals.discount).toBeGreaterThan(0);
    const second = await spend(me.id, true, big);
    const placed = await getTrackedOrder(forno, second.trackingToken);
    expect(placed.discount).toBe(quote.totals.discount);
    expect(await balance()).toBeLessThan(earned);
    await changeStatus(forno, { userId: owner, role: "owner" }, placed.id, { status: "rejected", reason: "test" });
    expect(await balance()).toBe(earned);
    await expect(quoteOrder(forno, { type: "takeaway", lines: big, usePoints: true })).resolves.toMatchObject({ points: null, totals: { discount: 0 } });
    await withTenant(forno, (db) => db.query("update restaurant_settings set points_per_unit=0"));
  });
});

describe("meal deal and loyalty", () => {
  it("discounts a main, side and drink on the server", async () => {
    const two = await quoteOrder(forno, { type: "takeaway", lines: [main, drink] });
    expect(two.totals.discount).toBe(0);
    const { totals } = await quoteOrder(forno, { type: "takeaway", lines: [main, side, drink] });
    expect([totals.discountLabel, totals.discount]).toEqual(["Meal deal", Math.round(totals.subtotal / 10)]);
  });
  it("gives one reward after eight completed orders, and only once", async () => {
    const me = await account("loyal@example.com");
    for (let n = 0; n < 8; n++) await finish((await order([main], me.id)).trackingToken);
    const stamps = () => withTenant(forno, (db) => loyaltyFor(db, me.id, 8, 20));
    expect((await stamps())?.rewardReady).toBe(true);
    expect((await quoteOrder(forno, { type: "takeaway", lines: [main] })).totals.discount).toBe(0);
    const reward = await getTrackedOrder(forno, (await order([main], me.id)).trackingToken);
    expect([reward.discountLabel, reward.discount]).toEqual(["Loyalty reward", Math.round(reward.subtotal / 5)]);
    expect((await stamps())?.rewardReady).toBe(false);
    expect((await quoteOrder(forno, { type: "takeaway", lines: [main] }, me.id)).totals.discount).toBe(0);
  });
});

describe("reorder and reviews", () => {
  it("rebuilds the same cart from today's menu", async () => {
    const { trackingToken } = await order([{ ...main, quantity: 2 }, drink]);
    const again = await reorderLines(forno, trackingToken);
    expect(again.missing).toBe(0);
    expect(again.lines.map((l) => [l.itemId, l.quantity, l.addOnIds.length])).toEqual([[main.itemId, 2, main.addOnIds.length], [drink.itemId, 1, drink.addOnIds.length]]);
    await expect(reorderLines(kumo, trackingToken)).rejects.toThrow(/Order/);
  });
  it("takes one review per served order and holds it for moderation", async () => {
    const { trackingToken } = await order([main]);
    const review = () => addReview(forno, trackingToken, { rating: 4, body: "Lovely crust" });
    await expect(review()).rejects.toThrow(/once you/);
    await finish(trackingToken);
    await review();
    await expect(review()).rejects.toThrow(/already/);
    const saved = (await allReviews(forno)).find((r) => r.body === "Lovely crust")!;
    expect([saved.author, saved.published]).toEqual(["Ada", false]);
  });
});

describe("calling staff to a table", () => {
  it("keeps one open request per table and kind, scoped to the restaurant", async () => {
    const [t] = await listTables(forno);
    const table = { tableId: t.id, number: t.number };
    await requestService(forno, table, "waiter");
    await requestService(forno, table, "waiter");
    await requestService(forno, table, "bill", "Split 3 ways");
    const open = await openRequests(forno);
    expect(open.map((r) => r.kind).sort()).toEqual(["bill", "waiter"]);
    expect(await openRequests(kumo)).toHaveLength(0);
    await expect(resolveRequest(kumo, owner, open[0].id)).rejects.toThrow(/Request/);
    await resolveRequest(forno, owner, open[0].id);
    expect(await openRequests(forno)).toHaveLength(1);
  });
});

describe("email confirmation", () => {
  const linkFor = (kept: string[]) => (token: string) => { kept.push(token); return `http://x/#token=${token}`; };
  it("marks the address confirmed once, from the newest link, at that restaurant only", async () => {
    const me = await account("confirm@example.com");
    expect(me.verified).toBe(false);
    const links: string[] = [];
    await sendConfirmation(forno, me, linkFor(links));
    await sendConfirmation(forno, me, linkFor(links));
    await expect(confirmEmail(forno, links[0])).rejects.toThrow(/expired/);
    await expect(confirmEmail(kumo, links[1])).rejects.toThrow(/expired/);
    await expect(resetCustomerPassword(forno, links[1], "another-long-password")).rejects.toThrow(/expired/);
    await confirmEmail(forno, links[1]);
    await expect(confirmEmail(forno, links[1])).rejects.toThrow(/expired/);
    const again = await customerFromToken(forno, await signInCustomer(forno, "confirm@example.com", "a-long-password"));
    expect(again?.verified).toBe(true);
  });
});
