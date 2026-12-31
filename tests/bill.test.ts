import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { clock } from "@/lib/clock";
import { signIn, staffFromToken } from "@/modules/auth";
import { getBill, type Diner } from "@/modules/bill";
import { openRequests, requestService } from "@/modules/extras";
import { getMenu } from "@/modules/menu";
import { createOrder } from "@/modules/orders";
import { checkBillPayment, recordBillPayment, startBillPayment } from "@/modules/payments";
import { listTables } from "@/modules/tables";
import { resolveTenant } from "@/modules/tenancy";
import type { CartLine } from "@/modules/types";

let forno = "";
let kumo = "";
let owner = "";
let line: CartLine;
let table: { tableId: string; qrId: string; number: number };
const guest = (visit: string): Diner => ({ visit, customerId: null });
const order = (visit: string) => createOrder(forno, { type: "dine_in", lines: [line], idempotencyKey: crypto.randomUUID() }, { ...table, visit });

beforeAll(async () => {
  clock.now = () => new Date("2027-03-10T14:00:00Z");
  forno = (await resolveTenant("forno.localhost"))!.id;
  kumo = (await resolveTenant("kumo.localhost"))!.id;
  const item = (await getMenu(forno)).items.find((i) => i.name === "Margherita")!;
  line = { itemId: item.id, variantId: item.variants[0].id, addOnIds: item.groups.flatMap((g) => g.options.slice(0, g.min)).map((o) => o.id), quantity: 1 };
  owner = (await staffFromToken(forno, await signIn(forno, "owner@forno.test", "local-demo-pass")))!.userId;
  const [t] = await listTables(forno);
  const { platformQuery } = await import("@/db/client");
  const [qr] = await platformQuery<{ id: string }>("select id from table_qr_codes where table_id=$1 and revoked_at is null", [t.id]);
  table = { tableId: t.id, qrId: qr.id, number: t.number };
});
afterAll(() => { vi.unstubAllGlobals(); delete process.env.STRIPE_SECRET_KEY; });

describe("one bill per guest", () => {
  it("adds a reorder to the same guest's bill, not to their neighbour's", async () => {
    await order("anna");
    await order("anna");
    await order("ben");
    const anna = await getBill(forno, guest("anna"));
    expect(anna.orders).toHaveLength(2);
    expect(anna.due).toBe(anna.orders[0].total + anna.orders[1].total);
    expect((await getBill(forno, guest("ben"))).orders).toHaveLength(1);
    expect((await getBill(kumo, guest("anna"))).orders).toHaveLength(0);
    expect((await getBill(forno, { visit: null, customerId: null })).orders).toHaveLength(0);
  });

  it("lets staff take the whole bill in cash, without touching other guests", async () => {
    await requestService(forno, table, "bill", "Paying by cash", guest("anna"));
    await requestService(forno, table, "bill", "Paying by card", guest("ben"));
    const asked = await openRequests(forno);
    expect(asked).toHaveLength(2);
    const anna = asked.find((r) => r.note === "Paying by cash")!;
    expect([anna.orders, anna.due]).toEqual([2, (await getBill(forno, guest("anna"))).due]);
    await recordBillPayment(forno, owner, anna.id, "cash");
    expect((await getBill(forno, guest("anna"))).due).toBe(0);
    expect((await getBill(forno, guest("ben"))).due).toBeGreaterThan(0);
    await expect(recordBillPayment(forno, owner, anna.id, "cash")).rejects.toThrow(/Request/);
  });

  it("takes one online payment for every unpaid order, and closes an out-of-date page", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_fake";
    const sessions = new Map<string, { id: string; url: string; status: string; payment_status: string; amount_total: number; currency: string; metadata: object }>();
    let n = 0;
    vi.stubGlobal("fetch", async (url: string, init: { method: string; body?: URLSearchParams }) => {
      const [, id, expire] = /checkout\/sessions\/?([^/]*)(\/expire)?$/.exec(url)!;
      if (expire) sessions.get(id)!.status = "expired";
      if (id) return Response.json(sessions.get(id));
      const session = {
        id: `cs_bill_${++n}`, url: `https://pay.example/${n}`, status: "open", payment_status: "unpaid",
        amount_total: Number(init.body!.get("line_items[0][price_data][unit_amount]")), currency: "usd", metadata: { tenant_id: forno },
      };
      sessions.set(session.id, session);
      return Response.json(session);
    });
    const pay = () => startBillPayment(forno, guest("cara"), "http://x/bill");
    await order("cara");
    await order("cara");
    const first = await pay();
    expect(sessions.get("cs_bill_1")!.amount_total).toBe((await getBill(forno, guest("cara"))).due);
    expect((await pay()).url).toBe(first.url);
    await order("cara");
    await pay();
    expect(sessions.get("cs_bill_1")!.status).toBe("expired");
    expect(sessions.get("cs_bill_2")!.amount_total).toBe((await getBill(forno, guest("cara"))).due);
    Object.assign(sessions.get("cs_bill_2")!, { status: "complete", payment_status: "paid" });
    await checkBillPayment(forno, guest("cara"));
    const bill = await getBill(forno, guest("cara"));
    expect([bill.due, bill.orders.every((o) => o.paid)]).toEqual([0, true]);
  });
});
