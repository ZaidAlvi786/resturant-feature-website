import { platformQuery } from "@/db/client";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    // Fails the deployment early if the signing secret is missing, instead of at the first table scan.
    if (process.env.NODE_ENV === "production" && (process.env.APP_SECRET?.length ?? 0) < 32) throw new Error("APP_SECRET is missing");
    await platformQuery("select 1 from tenants limit 1");
    return Response.json({ ok: true });
  } catch (error) {
    console.error(`[health] ${(error as Error).message}`);
    return Response.json({ ok: false }, { status: 503 });
  }
}
