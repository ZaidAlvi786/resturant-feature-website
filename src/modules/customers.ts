/** Guest accounts. Everything runs through `withTenant`, so an account only ever exists at one restaurant. */
import { withTenant, type Db } from "@/db/client";
import { AppError } from "@/lib/errors";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/crypto";
import { sendMail } from "@/lib/mailer";

export const CUSTOMER_COOKIE = "customer_session";
export const CUSTOMER_TTL = 60 * 60 * 24 * 30;
export interface Customer { id: string; name: string; email: string; phone: string | null }

const columns = `id, name, email, contact_phone as phone`;
let decoyHash: Promise<string> | undefined;

async function openSession(db: Db, tenantId: string, customerId: string) {
  const token = randomToken(32);
  await db.query("delete from customer_sessions where expires_at < now()");
  await db.query("insert into customer_sessions (token_hash, tenant_id, customer_id, expires_at) values ($1,$2,$3, now() + make_interval(secs => $4))",
    [sha256(token), tenantId, customerId, CUSTOMER_TTL]);
  return token;
}

export async function signUp(tenantId: string, input: { name: string; email: string; phone?: string; password: string }) {
  const hash = await hashPassword(input.password);
  return withTenant(tenantId, async (db) => {
    const [row] = await db.query<{ id: string }>(
      `insert into customers (tenant_id, name, email, contact_phone, password_hash) values ($1,$2,$3,$4,$5)
       on conflict (tenant_id, email) where password_hash is not null do nothing returning id`,
      [tenantId, input.name, input.email.toLowerCase(), input.phone || null, hash]);
    if (!row) throw new AppError("email_in_use", "That email already has an account. Sign in, or reset your password.", 409);
    return openSession(db, tenantId, row.id);
  });
}

export async function signInCustomer(tenantId: string, email: string, password: string) {
  const [user] = await withTenant(tenantId, (db) => db.query<{ id: string; hash: string }>(
    `select id, password_hash as hash from customers where email=$1 and password_hash is not null`, [email.toLowerCase()]));
  // Hash even when there is no account, so response time doesn't reveal which emails exist.
  const ok = await verifyPassword(password, user?.hash ?? (await (decoyHash ??= hashPassword(randomToken()))));
  if (!user || !ok) throw new AppError("invalid_credentials", "Email or password is incorrect.", 401);
  return withTenant(tenantId, (db) => openSession(db, tenantId, user.id));
}

export async function customerFromToken(tenantId: string, token: string | undefined): Promise<Customer | null> {
  if (!token) return null;
  const [row] = await withTenant(tenantId, (db) => db.query<Customer>(
    `select ${columns} from customers where id=(select customer_id from customer_sessions where token_hash=$1 and expires_at > now())`, [sha256(token)]));
  return row ?? null;
}

export const signOutCustomer = (tenantId: string, token: string) =>
  withTenant(tenantId, (db) => db.query("delete from customer_sessions where token_hash=$1", [sha256(token)]));

export const updateProfile = (tenantId: string, id: string, input: { name: string; phone?: string }) =>
  withTenant(tenantId, async (db) => void (await db.query("update customers set name=$2, contact_phone=$3 where id=$1", [id, input.name, input.phone || null])));

/** Says nothing about whether the address has an account. */
export async function requestCustomerReset(tenantId: string, email: string, restaurant: string, linkFor: (token: string) => string) {
  const token = await withTenant(tenantId, async (db) => {
    const [user] = await db.query<{ id: string }>("select id from customers where email=$1 and password_hash is not null", [email.toLowerCase()]);
    if (!user) return null;
    const token = randomToken(32);
    await db.query("delete from customer_tokens where customer_id=$1", [user.id]);
    await db.query("insert into customer_tokens (token_hash, tenant_id, customer_id, expires_at) values ($1,$2,$3, now() + interval '1 hour')", [sha256(token), tenantId, user.id]);
    return token;
  });
  if (!token) return;
  // Not awaited, so response time doesn't reveal whether an email was sent.
  void sendMail({
    to: email, fromName: restaurant, subject: `Reset your ${restaurant} password`,
    text: `Choose a new password here. The link works once and expires in 1 hour.\n\n${linkFor(token)}\n\nIf you didn't ask for this, ignore this message.`,
  }).catch((error) => console.error(JSON.stringify({ level: "error", event: "mail_failed", error: String(error) })));
}

export async function resetCustomerPassword(tenantId: string, token: string, password: string) {
  const hash = await hashPassword(password);
  await withTenant(tenantId, async (db) => {
    const [row] = await db.query<{ id: string }>(
      `delete from customer_tokens where token_hash=$1 and expires_at > now() returning customer_id as id`, [sha256(token)]);
    if (!row) throw new AppError("invalid_link", "This link has expired or was already used. Ask for a new one.", 410);
    await db.query("update customers set password_hash=$2 where id=$1", [row.id, hash]);
    await db.query("delete from customer_sessions where customer_id=$1", [row.id]);
  });
}

export interface Loyalty { every: number; percent: number; stamps: number; rewardReady: boolean }

/** One stamp per completed order; every `every` stamps earn one discounted order. */
export async function loyaltyFor(db: Db, customerId: string, every: number, percent: number): Promise<Loyalty | null> {
  if (!every) return null;
  const [n] = await db.query<{ done: number; used: number }>(
    `select count(*) filter (where status='completed')::int as done,
       count(*) filter (where loyalty_reward and status not in ('rejected','cancelled'))::int as used
     from orders where customer_id=$1`, [customerId]);
  const rewardReady = Math.floor(n.done / every) > n.used;
  return { every, percent, rewardReady, stamps: rewardReady ? every : n.done % every };
}
