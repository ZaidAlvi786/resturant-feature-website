/** Staff accounts and passwords.
 *
 *  Accounts are identified by email and can belong to several restaurants, so one restaurant's manager must never be able
 *  to take over an account another restaurant relies on:
 *  - managers can only add new emails, never attach an existing account (the operator does that from the command line);
 *  - a link a manager generates works only while the account belongs to that restaurant alone. */
import { platformQuery, platformTransaction, type Db } from "@/db/client";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/crypto";
import { AppError, notFound } from "@/lib/errors";
import { letter } from "@/lib/email";
import { deliverLater } from "@/lib/mailer";
import { getSettings, audit } from "./settings";
import type { Role } from "./types";

export const INVITE_HOURS = 72;
export const RESET_HOURS = 1;

export interface StaffMember { id: string; name: string; email: string; role: Role; pending: boolean; shared: boolean }
export interface Actor { userId: string; role: Role }

/** Owners manage anyone; managers manage floor and kitchen accounts only. */
export const canManage = (actor: Role, target: Role) => actor === "owner" || (actor === "manager" && (target === "staff" || target === "kitchen"));

export const listStaff = (tenantId: string) =>
  platformQuery<StaffMember>(
    `select u.id, u.name, u.email, m.role, u.password_set_at is null as pending,
       exists (select 1 from memberships o where o.user_id=u.id and o.tenant_id<>$1) as shared
     from memberships m join users u on u.id=m.user_id where m.tenant_id=$1 order by u.name, u.email`, [tenantId]);

/** Locks the restaurant's memberships and re-reads the actor's role, so concurrent changes can't leave it ownerless. */
async function lockMembers(db: Db, tenantId: string, actor: Actor) {
  const rows = await db.query<{ userId: string; role: Role }>(
    `select user_id as "userId", role from memberships where tenant_id=$1 for update`, [tenantId]);
  const me = rows.find((r) => r.userId === actor.userId);
  if (!me || (me.role !== "owner" && me.role !== "manager")) throw new AppError("forbidden", "Your role doesn't allow this.", 403);
  return { members: rows, actorRole: me.role };
}

async function targetOf(db: Db, tenantId: string, actor: Actor, userId: string) {
  const { members, actorRole } = await lockMembers(db, tenantId, actor);
  const target = members.find((m) => m.userId === userId);
  if (!target) throw notFound("Staff member");
  if (userId === actor.userId) throw new AppError("self", "You can't change your own access. Ask another owner.", 409);
  if (!canManage(actorRole, target.role)) throw new AppError("forbidden", "Your role can't manage this account.", 403);
  return { actorRole, target };
}

async function issueToken(db: Db, userId: string, issuerTenantId: string | null, hours: number) {
  const token = randomToken(32);
  // One live link per issuer: asking again retires the previous one.
  await db.query("delete from password_tokens where user_id=$1 and issuer_tenant_id is not distinct from $2", [userId, issuerTenantId]);
  await db.query(
    "insert into password_tokens (token_hash, user_id, issuer_tenant_id, expires_at) values ($1,$2,$3, now() + make_interval(hours => $4))",
    [sha256(token), userId, issuerTenantId, hours]);
  return token;
}

export async function addMember(tenantId: string, actor: Actor, input: { email: string; name: string; role: Role }) {
  const unusable = await hashPassword(randomToken(32));
  return platformTransaction(async (db) => {
    const { actorRole } = await lockMembers(db, tenantId, actor);
    if (!canManage(actorRole, input.role)) throw new AppError("forbidden", "Your role can't create that kind of account.", 403);
    const [user] = await db.query<{ id: string }>(
      "insert into users (email, name, password_hash) values ($1,$2,$3) on conflict (email) do nothing returning id",
      [input.email.toLowerCase(), input.name, unusable]);
    if (!user) throw new AppError("email_in_use", "That email already has an account. If they should work here too, ask the platform operator to add them.", 409);
    await db.query("insert into memberships (user_id, tenant_id, role) values ($1,$2,$3)", [user.id, tenantId, input.role]);
    await audit(db, tenantId, actor.userId, "staff.add", "user", user.id, { role: input.role });
    return { id: user.id, token: await issueToken(db, user.id, tenantId, INVITE_HOURS) };
  });
}

export function changeRole(tenantId: string, actor: Actor, userId: string, role: Role) {
  return platformTransaction(async (db) => {
    const { actorRole, target } = await targetOf(db, tenantId, actor, userId);
    if (!canManage(actorRole, role)) throw new AppError("forbidden", "Your role can't grant that access.", 403);
    await db.query("update memberships set role=$3 where tenant_id=$1 and user_id=$2", [tenantId, userId, role]);
    // A pending link was issued for the old role: retire it.
    await db.query("delete from password_tokens where user_id=$1 and issuer_tenant_id=$2", [userId, tenantId]);
    await audit(db, tenantId, actor.userId, "staff.role", "user", userId, { from: target.role, to: role });
  });
}

export function removeMember(tenantId: string, actor: Actor, userId: string) {
  return platformTransaction(async (db) => {
    await targetOf(db, tenantId, actor, userId);
    await db.query("delete from memberships where tenant_id=$1 and user_id=$2", [tenantId, userId]);
    await db.query("delete from password_tokens where user_id=$1 and issuer_tenant_id=$2", [userId, tenantId]);
    // An account with no restaurant left is deleted, taking its sessions and links with it.
    await db.query("delete from users where id=$1 and not exists (select 1 from memberships where user_id=$1)", [userId]);
    await audit(db, tenantId, actor.userId, "staff.remove", "user", userId);
  });
}

/** A one-time link for a manager to hand to a colleague. */
export function createResetLink(tenantId: string, actor: Actor, userId: string) {
  return platformTransaction(async (db) => {
    await targetOf(db, tenantId, actor, userId);
    const [other] = await db.query("select 1 from memberships where user_id=$1 and tenant_id<>$2", [userId, tenantId]);
    if (other) throw new AppError("shared_account", "This account is also used at another restaurant. They need to use “Forgot password” themselves.", 409);
    await audit(db, tenantId, actor.userId, "staff.reset_link", "user", userId);
    return { token: await issueToken(db, userId, tenantId, INVITE_HOURS) };
  });
}

/** Self-service. Says nothing about whether the address exists. `linkFor` must build the URL from a registered host. */
export async function requestReset(tenantId: string, email: string, linkFor: (token: string) => string) {
  const token = await platformTransaction(async (db) => {
    const [user] = await db.query<{ id: string }>(
      "select u.id from users u join memberships m on m.user_id=u.id where u.email=$1 and m.tenant_id=$2", [email.toLowerCase(), tenantId]);
    return user ? issueToken(db, user.id, null, RESET_HOURS) : null;
  });
  if (!token) return;
  const brand = await getSettings(tenantId);
  deliverLater({
    to: email, fromName: brand.name, subject: `Reset your ${brand.name} staff password`,
    ...letter(brand, {
      heading: "Reset your staff password",
      intro: "Choose a new password for your staff account.",
      button: { label: "Choose a new password", url: linkFor(token) },
      note: `The link works once and expires in ${RESET_HOURS} hour. If you didn't ask for this, ignore this message.`,
    }),
  });
}

export async function setPasswordWithToken(tenantId: string, token: string, password: string) {
  const hash = await hashPassword(password);
  await platformTransaction(async (db) => {
    const invalid = new AppError("invalid_link", "This link has expired or was already used. Ask for a new one.", 410);
    const [row] = await db.query<{ userId: string; issuer: string | null }>(
      `delete from password_tokens where token_hash=$1 and expires_at > now() returning user_id as "userId", issuer_tenant_id as issuer`, [sha256(token)]);
    if (!row) throw invalid;
    const memberships = await db.query<{ tenantId: string }>(`select tenant_id as "tenantId" from memberships where user_id=$1`, [row.userId]);
    if (!memberships.some((m) => m.tenantId === tenantId)) throw invalid;
    if (row.issuer && memberships.some((m) => m.tenantId !== row.issuer)) throw invalid;
    await replacePassword(db, row.userId, hash);
    await audit(db, tenantId, row.userId, "password.set", "user", row.userId);
  });
}

/** Ends every session and outstanding link, on every restaurant. */
async function replacePassword(db: Db, userId: string, hash: string) {
  await db.query("update users set password_hash=$2, password_set_at=now() where id=$1", [userId, hash]);
  await db.query("delete from sessions where user_id=$1", [userId]);
  await db.query("delete from password_tokens where user_id=$1", [userId]);
}

export async function changeOwnPassword(tenantId: string, userId: string, current: string, password: string) {
  const [user] = await platformQuery<{ passwordHash: string }>(`select password_hash as "passwordHash" from users where id=$1`, [userId]);
  if (!user || !(await verifyPassword(current, user.passwordHash))) throw new AppError("invalid_credentials", "Your current password is incorrect.", 403);
  const hash = await hashPassword(password);
  await platformTransaction(async (db) => {
    await replacePassword(db, userId, hash);
    await audit(db, tenantId, userId, "password.change", "user", userId);
  });
}
