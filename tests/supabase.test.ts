import { afterEach, describe, expect, it, vi } from "vitest";
import { platformQuery, withTenant } from "@/db/client";
import { readImage, saveImage } from "@/lib/storage";
import { publish, realtimeFor } from "@/modules/events";
import { resolveTenant } from "@/modules/tenancy";

const configure = () => {
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", "secret-key");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "public-key");
};
const stubFetch = () => {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => { void url; void init; return new Response("x", { status: 200 }); });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("on Supabase", () => {
  // The publishable key reaches browsers, and Supabase exposes the public schema through its own API.
  it("has row level security on every table", async () => {
    const open = await platformQuery<{ relname: string }>(
      "select relname from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p') and not relrowsecurity");
    expect(open).toEqual([]);
  });

  it("broadcasts only after the change is committed", async () => {
    const tenantId = (await resolveTenant("forno.localhost"))!.id;
    configure();
    const fetch = stubFetch();
    await expect(withTenant(tenantId, async (db) => {
      await publish(db, { tenantId, kind: "reservation.created" });
      throw new Error("rolled back");
    })).rejects.toThrow("rolled back");
    expect(fetch).not.toHaveBeenCalled();

    await withTenant(tenantId, async (db) => {
      await publish(db, { tenantId, orderId: "o1", kind: "order.created" });
      expect(fetch).not.toHaveBeenCalled();
    });
    const body = JSON.parse(fetch.mock.calls[0][1]!.body as string);
    expect(body.messages.map((m: { topic: string }) => m.topic)).toEqual([realtimeFor({ tenantId })!.topic, realtimeFor({ orderId: "o1" })!.topic]);
    expect(JSON.stringify(body)).not.toContain(tenantId);
  });

  it("gives browsers the publishable key and never the secret one", () => {
    configure();
    expect(JSON.stringify(realtimeFor({ tenantId: "t" }))).toContain("public-key");
    expect(JSON.stringify(realtimeFor({ tenantId: "t" }))).not.toContain("secret-key");
    expect(realtimeFor({ tenantId: "a" })!.topic).not.toBe(realtimeFor({ tenantId: "b" })!.topic);
  });

  it("keeps each restaurant's photos in its own folder of the bucket", async () => {
    configure();
    const fetch = stubFetch();
    const url = await saveImage("tenant-a", new File([new Uint8Array([0xff, 0xd8, 0, 0])], "x.jpg"));
    const name = url.split("/").pop()!;
    expect(fetch.mock.calls[0][0]).toBe(`https://example.supabase.co/storage/v1/object/menu-photos/tenant-a/${name}`);
    await readImage("tenant-b", name);
    expect(fetch.mock.calls[1][0]).toContain(`/menu-photos/tenant-b/${name}`);
  });
});
