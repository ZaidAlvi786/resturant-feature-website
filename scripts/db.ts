/** npm run db:migrate | db:seed | db:reset
 *  Give an existing account access to another restaurant: npx tsx scripts/db.ts add-member <slug> <email> <role>
 *  Set someone's password (NEW_PASSWORD):                  npx tsx scripts/db.ts set-password <email>
 *  Add the stock photos to an existing demo database:     npx tsx scripts/db.ts demo-photos
 *  Add newer demo dishes to an existing demo database:    npx tsx scripts/db.ts demo-menu
 *  Serve a restaurant on another address:                  npx tsx scripts/db.ts add-domain <slug> <domain>
 *  Onboard a restaurant: npx tsx scripts/db.ts create-tenant <slug> "<name>" <domain> <ownerEmail>  (password in OWNER_PASSWORD) */
import { rmSync } from "node:fs";
import { addDemoPhotos } from "../src/db/demo-photos";
import { hashPassword } from "../src/lib/crypto";
import { getDriver, migrate } from "../src/db/client";
import { addDemoMenu, createTenant, seed } from "../src/db/seed";

const [command, ...args] = process.argv.slice(2);
if (command === "reset") {
  if (process.env.DATABASE_URL) throw new Error("reset only works on the embedded development database");
  rmSync(".data/pglite", { recursive: true, force: true });
}
const db = await getDriver(); // the embedded database migrates and seeds itself here
if (command === "migrate") console.log("Applied:", (await migrate(db)).join(", ") || "up to date");
else if (command === "seed") {
  const [{ count }] = await db.query<{ count: number }>("select count(*)::int as count from tenants");
  if (count) console.log("Already seeded.");
  else {
    const own = process.env.SEED_ADMIN_PASSWORD;
    const remote = process.env.DATABASE_URL && !/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL);
    if (remote && (!own || own === "local-demo-pass" || own.length < 10))
      throw new Error("Seeding a server database creates demo accounts: set SEED_ADMIN_PASSWORD to your own (10+ characters).");
    await db.transaction(seed);
  }
} else if (command === "create-tenant") {
  const [slug, name, domain, ownerEmail] = args;
  const password = process.env.OWNER_PASSWORD;
  if (!slug || !name || !domain || !ownerEmail || !password || password.length < 10)
    throw new Error('usage: create-tenant <slug> "<name>" <domain> <ownerEmail>, with OWNER_PASSWORD (10+ characters) set');
  await db.transaction((tx) => createTenant(tx, { slug, name, domains: [domain], ownerEmail, ownerName: name, password }));
  console.log(`Created ${name} at ${domain}`);
}
else if (command === "add-domain") {
  const [slug, domain] = args;
  if (!slug || !domain || /[/:]/.test(domain)) throw new Error("usage: add-domain <slug> <domain>  (host name only, no https:// or port)");
  const rows = await db.query(
    "insert into tenant_domains (domain, tenant_id) select $1, id from tenants where slug=$2 on conflict (domain) do nothing returning domain",
    [domain.toLowerCase(), slug]);
  console.log(rows.length ? `${domain} now serves ${slug}` : "No such restaurant, or the domain is already taken.");
}
else if (command === "add-member") {
  const [slug, email, role] = args;
  if (!["owner", "manager", "staff", "kitchen"].includes(role)) throw new Error("usage: add-member <slug> <email> <owner|manager|staff|kitchen>");
  const rows = await db.query(
    `insert into memberships (user_id, tenant_id, role) select u.id, t.id, $3 from users u, tenants t where u.email=$1 and t.slug=$2
     on conflict (user_id, tenant_id) do update set role=excluded.role returning user_id`, [email?.toLowerCase(), slug, role]);
  console.log(rows.length ? `${email} is now ${role} at ${slug}` : "No such account or restaurant.");
} else if (command === "set-password") {
  const password = process.env.NEW_PASSWORD;
  if (!args[0] || !password || password.length < 10) throw new Error("usage: set-password <email>, with NEW_PASSWORD (10+ characters) set");
  const rows = await db.query<{ id: string }>("update users set password_hash=$2, password_set_at=now() where email=$1 returning id",
    [args[0].toLowerCase(), await hashPassword(password)]);
  for (const { id } of rows) {
    await db.query("delete from sessions where user_id=$1", [id]);
    await db.query("delete from password_tokens where user_id=$1", [id]);
  }
  console.log(rows.length ? "Password changed and sessions ended." : "No such account.");
}
else if (command === "demo-menu") {
  await db.transaction(addDemoMenu);
  console.log("Demo dishes added.");
}
else if (command === "demo-photos") {
  await db.transaction(addDemoPhotos);
  console.log("Demo photos added.");
}
await db.close();
