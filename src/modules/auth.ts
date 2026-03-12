import { platformQuery } from "@/db/client";
import { AppError } from "@/lib/errors";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/crypto";
import type { Role } from "./types";

export const SESSION_COOKIE = "staff_session";
export const SESSION_TTL = 60 * 60 * 12;
export interface StaffUser { userId: string; name: string; email: string; role: Role }

let decoyHash: Promise<string> | undefined;

export async function signIn(tenantId: string, email: string, password: string) {
