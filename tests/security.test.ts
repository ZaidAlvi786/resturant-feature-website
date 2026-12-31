import { beforeAll, describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/account/login/route";
import { clock } from "@/lib/clock";
import { signUp } from "@/modules/customers";
import { getMenu } from "@/modules/menu";
import { createOrder } from "@/modules/orders";
import { createReservation, getAvailability } from "@/modules/reservations";
import { resolveTenant } from "@/modules/tenancy";

let forno = "";
beforeAll(async () => {
  clock.now = () => new Date("2027-03-10T14:00:00Z");
  forno = (await resolveTenant("forno.localhost"))!.id;
});

/** Each call comes from a new address, as a guesser with many machines would. */
let address = 0;
const signInAs = async (password: string, headers: Record<string, string> = {}) => {
  const res = await login(new Request("http://forno.localhost/api/account/login", {
    method: "POST", headers: { host: "forno.localhost", "x-forwarded-for": `10.0.0.${++address}`, ...headers },
    body: JSON.stringify({ email: "target@example.com", password }),
  }), { params: Promise.resolve({}) });
  return res.status;
};

describe("sign-in protection", () => {
  it("stops guessing one account from many addresses", async () => {
    await signUp(forno, { name: "Target", email: "target@example.com", password: "a-long-password" });
    // A correct password clears the count.
    for (let n = 0; n < 9; n++) expect(await signInAs("wrong")).toBe(401);
    expect(await signInAs("a-long-password")).toBe(200);
    for (let n = 0; n < 10; n++) expect(await signInAs("wrong")).toBe(401);
    expect(await signInAs("a-long-password")).toBe(429);
  });
  it("refuses requests sent from another site or a sandboxed frame", async () => {
    expect(await signInAs("wrong", { origin: "https://evil.example" })).toBe(403);
    expect(await signInAs("wrong", { origin: "null" })).toBe(403);
  });
  it("refuses an oversized request by its declared size", async () => {
    expect(await signInAs("wrong", { "content-length": "5000000" })).toBe(413);
  });
});

describe("flooding", () => {
  it("caps unanswered reservations from one phone number, however it is typed", async () => {
    const date = "2027-03-12";
    const [slot] = (await getAvailability(forno, date, 2)).slots.filter((s) => s.available);
    const book = (phone: string) => createReservation(forno, { name: "Flood", phone, date, time: slot.time, guests: 2 });
    for (const phone of ["555 0199", "555-0199", "5550199"]) await book(phone);
    await expect(book("(555) 0199")).rejects.toThrow(/waiting/);
  });
  it("caps orders the restaurant has not answered", async () => {
    const item = (await getMenu(forno)).items.find((i) => i.name === "Margherita")!;
    const order = () => createOrder(forno, {
      type: "takeaway", idempotencyKey: crypto.randomUUID(), customerName: "Flood", customerPhone: "5550188",
      lines: [{ itemId: item.id, variantId: item.variants[0].id, addOnIds: item.groups.flatMap((g) => g.options.slice(0, g.min)).map((o) => o.id), quantity: 1 }],
    }, null);
    for (let n = 0; n < 5; n++) await order();
    await expect(order()).rejects.toThrow(/waiting/);
  });
});
