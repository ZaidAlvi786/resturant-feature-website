/** Guest accounts. Everything runs through `withTenant`, so an account only ever exists at one restaurant. */
import { withTenant, type Db } from "@/db/client";
import { AppError } from "@/lib/errors";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/crypto";
import { letter } from "@/lib/email";
import { deliverLater } from "@/lib/mailer";
import { getSettings } from "./settings";

export const CUSTOMER_COOKIE = "customer_session";
export const CUSTOMER_TTL = 60 * 60 * 24 * 30;
export interface Customer { id: string; name: string; email: string; phone: string | null; verified: boolean }
const CONFIRM_DAYS = 3;

const columns = `id, name, email, contact_phone as phone, email_verified_at is not null as verified`;
let decoyHash: Promise<string> | undefined;

async function openSession(db: Db, tenantId: string, customerId: string) {
  const token = randomToken(32);
  await db.query("delete from customer_sessions where expires_at < now()");
  await db.query("insert into customer_sessions (token_hash, tenant_id, customer_id, expires_at) values ($1,$2,$3, now() + make_interval(secs => $4))",
    [sha256(token), tenantId, customerId, CUSTOMER_TTL]);
  return token;
}

/** One live link of each kind per customer: asking again retires the previous one. */
async function issueToken(db: Db, tenantId: string, customerId: string, purpose: "reset" | "confirm", hours: number) {
  const token = randomToken(32);
  await db.query("delete from customer_tokens where customer_id=$1 and purpose=$2", [customerId, purpose]);
  await db.query(
    "insert into customer_tokens (token_hash, tenant_id, customer_id, purpose, expires_at) values ($1,$2,$3,$4, now() + make_interval(hours => $5))",
    [sha256(token), tenantId, customerId, purpose, hours]);
  return token;
}

/** Takes a link's token out of use and says whose it was. */
async function spendToken(db: Db, token: string, purpose: "reset" | "confirm") {
  const [row] = await db.query<{ id: string }>(
    `delete from customer_tokens where token_hash=$1 and purpose=$2 and expires_at > now() returning customer_id as id`, [sha256(token), purpose]);
  if (!row) throw new AppError("invalid_link", "This link has expired or was already used. Ask for a new one.", 410);
  return row.id;
}

export async function sendConfirmation(tenantId: string, customer: Customer, linkFor: (token: string) => string) {
  if (customer.verified) return;
  const token = await withTenant(tenantId, (db) => issueToken(db, tenantId, customer.id, "confirm", CONFIRM_DAYS * 24));
  const brand = await getSettings(tenantId);
  deliverLater({
    to: customer.email, fromName: brand.name, subject: `Confirm your email for ${brand.name}`,
    ...letter(brand, {
      heading: "Confirm your email",
      intro: `Hi ${customer.name}, thanks for creating an account. Please confirm this is your email address.`,
      button: { label: "Confirm my email", url: linkFor(token) },
      note: `The link works once and expires in ${CONFIRM_DAYS} days. If you didn't create an account, ignore this message.`,
    }),
  });
}

export const confirmEmail = (tenantId: string, token: string) => withTenant(tenantId, async (db) => {
  const id = await spendToken(db, token, "confirm");
  await db.query("update customers set email_verified_at=now() where id=$1", [id]);
});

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
export async function requestCustomerReset(tenantId: string, email: string, linkFor: (token: string) => string) {
  const token = await withTenant(tenantId, async (db) => {
    const [user] = await db.query<{ id: string }>("select id from customers where email=$1 and password_hash is not null", [email.toLowerCase()]);
    if (!user) return null;
    return issueToken(db, tenantId, user.id, "reset", 1);
  });
  if (!token) return;
  const brand = await getSettings(tenantId);
  deliverLater({
    to: email, fromName: brand.name, subject: `Reset your ${brand.name} password`,
    ...letter(brand, {
      heading: "Reset your password",
      intro: "Choose a new password for your account.",
      button: { label: "Choose a new password", url: linkFor(token) },
      note: "The link works once and expires in 1 hour. If you didn't ask for this, ignore this message.",
    }),
  });
}

export async function resetCustomerPassword(tenantId: string, token: string, password: string) {
  const hash = await hashPassword(password);
  await withTenant(tenantId, async (db) => {
    const id = await spendToken(db, token, "reset");
    // Opening an emailed link also proves the address is theirs.
    await db.query("update customers set password_hash=$2, email_verified_at=coalesce(email_verified_at, now()) where id=$1", [id, hash]);
    await db.query("delete from customer_sessions where customer_id=$1", [id]);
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
