import { createHmac } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { signIn, staffFromToken } from "@/modules/auth";
import { clock } from "@/lib/clock";
import { verifyWebhook } from "@/lib/stripe";
import { getMenu } from "@/modules/menu";
import { cancelByCustomer, createOrder, getTrackedOrder } from "@/modules/orders";
import { checkOnlinePayment, recordPayment, settleFromWebhook, startOnlinePayment } from "@/modules/payments";
import { resolveTenant } from "@/modules/tenancy";
import type { CartLine, PaymentMethod } from "@/modules/types";

let forno = "";
let kumo = "";
let owner = "";
let line: CartLine;
const order = (paymentMethod?: PaymentMethod) => createOrder(forno, {
  type: "takeaway", lines: [line], idempotencyKey: crypto.randomUUID(), customerName: "Test", customerPhone: "5550100", paymentMethod,
}, null);

beforeAll(async () => {
  clock.now = () => new Date("2027-03-10T14:00:00Z");
  forno = (await resolveTenant("forno.localhost"))!.id;
  kumo = (await resolveTenant("kumo.localhost"))!.id;
  const item = (await getMenu(forno)).items.find((i) => i.name === "Margherita")!;
  line = { itemId: item.id, variantId: item.variants[1].id, addOnIds: item.groups.filter((g) => g.min > 0).map((g) => g.options[0].id), quantity: 1 };
  owner = (await staffFromToken(forno, await signIn(forno, "owner@forno.test", "local-demo-pass")))!.userId;
});
afterAll(() => { vi.unstubAllGlobals(); delete process.env.STRIPE_SECRET_KEY; });

describe("paying at the restaurant", () => {
  it("starts unpaid and is marked paid once", async () => {
    const { trackingToken } = await order("card");
    const before = await getTrackedOrder(forno, trackingToken);
    expect([before.paymentMethod, before.paymentStatus]).toEqual(["card", "unpaid"]);
    await expect(recordPayment(kumo, owner, before.id, "cash")).rejects.toThrow(/Order/);
    await recordPayment(forno, owner, before.id, "cash");
    const after = await getTrackedOrder(forno, trackingToken);
    expect([after.paymentMethod, after.paymentStatus]).toEqual(["cash", "paid"]);
    await expect(recordPayment(forno, owner, before.id, "cash")).rejects.toThrow(/already/);
    await expect(cancelByCustomer(forno, trackingToken)).rejects.toThrow(/staff/);
  });
  it("offers no online payment without a provider key", async () => {
    await expect(order("online")).rejects.toThrow(/isn’t set up/);
  });
});

describe("online card payment (provider faked)", () => {
  it("only trusts the amount the server asked for", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_fake";
    const { trackingToken } = await order("online");
    const { id, total } = await getTrackedOrder(forno, trackingToken);
    const session = { id: "cs_1", url: "https://pay.example/cs_1", status: "open", payment_status: "unpaid", amount_total: total, currency: "usd", metadata: { order_id: id, tenant_id: forno } };
    vi.stubGlobal("fetch", async () => Response.json(session));
    expect((await startOnlinePayment(forno, trackingToken, "http://x/order")).url).toBe(session.url);
    await checkOnlinePayment(forno, trackingToken);
    expect((await getTrackedOrder(forno, trackingToken)).paymentStatus).toBe("unpaid");
    const paid = { ...session, status: "complete" as const, payment_status: "paid" };
    await expect(settleFromWebhook({ ...paid, amount_total: 1 })).rejects.toThrow(/match/);
    expect(await settleFromWebhook(paid)).toBe(true);
    expect(await settleFromWebhook(paid)).toBe(false);
    expect((await getTrackedOrder(forno, trackingToken)).paymentStatus).toBe("paid");
  });
  it("accepts only correctly signed, recent webhooks", () => {
    const now = Date.now(), t = Math.floor(now / 1000);
    const sign = (time: number) => `t=${time},v1=${createHmac("sha256", "whsec").update(`${time}.{}`).digest("hex")}`;
    expect(verifyWebhook("{}", sign(t), "whsec", now)).toBe(true);
    expect(verifyWebhook("{ }", sign(t), "whsec", now)).toBe(false);
    expect(verifyWebhook("{}", sign(t - 600), "whsec", now)).toBe(false);
    expect(verifyWebhook("{}", null, "whsec", now)).toBe(false);
  });
});
