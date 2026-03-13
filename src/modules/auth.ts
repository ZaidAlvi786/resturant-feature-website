import { platformQuery } from "@/db/client";
import { AppError } from "@/lib/errors";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/crypto";
import type { Role } from "./types";

export const SESSION_COOKIE = "staff_session";
export const SESSION_TTL = 60 * 60 * 12;
export interface StaffUser { userId: string; name: string; email: string; role: Role }

let decoyHash: Promise<string> | undefined;

export async function signIn(tenantId: string, email: string, password: string) {
  const [user] = await platformQuery<{ id: string; passwordHash: string }>(
    `select u.id, u.password_hash as "passwordHash" from users u join memberships m on m.user_id=u.id
     where u.email=$1 and m.tenant_id=$2`, [email.toLowerCase(), tenantId]);
  // Hash even when the account is missing so response time doesn't reveal which emails exist.
  const ok = await verifyPassword(password, user?.passwordHash ?? (await (decoyHash ??= hashPassword(randomToken()))));
  if (!user || !ok) throw new AppError("invalid_credentials", "Email or password is incorrect.", 401);
  const token = randomToken(32);
  await platformQuery("delete from sessions where expires_at < now()");
  await platformQuery("insert into sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(secs => $3))",
    [sha256(token), user.id, SESSION_TTL]);
  return token;
}

/** A session is only valid for a tenant the user is a member of. */
export async function staffFromToken(tenantId: string, token: string | undefined): Promise<StaffUser | null> {
  if (!token) return null;
  const [user] = await platformQuery<StaffUser>(
    `select u.id as "userId", u.name, u.email, m.role from sessions s join users u on u.id=s.user_id
     join memberships m on m.user_id=u.id and m.tenant_id=$2 where s.token_hash=$1 and s.expires_at > now()`,
    [sha256(token), tenantId]);
  return user ?? null;
}
export const signOut = (token: string) => platformQuery("delete from sessions where token_hash=$1", [sha256(token)]);
