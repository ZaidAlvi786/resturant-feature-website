/** Runs before `next build` on Vercel: applies database migrations and makes sure the photo bucket exists.
 *  Production deployments only, so a preview branch can never change the live database. */
import { supabase } from "../src/lib/supabase";
import { ensureBucket } from "./supabase-bucket";

if (process.env.VERCEL_ENV !== "production") {
  console.log("Not a production deployment: database left untouched.");
} else {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in Vercel before deploying.");
  if (!supabase()?.publishableKey) throw new Error("Set SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_PUBLISHABLE_KEY in Vercel before deploying.");
  const { getDriver, migrate } = await import("../src/db/client");
  const db = await getDriver();
  console.log("Migrations:", (await migrate(db)).join(", ") || "up to date");
  await db.close();
  await ensureBucket();
}
