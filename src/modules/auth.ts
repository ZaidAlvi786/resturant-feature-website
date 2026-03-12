import { platformQuery } from "@/db/client";
import { AppError } from "@/lib/errors";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/crypto";
import type { Role } from "./types";

export const SESSION_COOKIE = "staff_session";
