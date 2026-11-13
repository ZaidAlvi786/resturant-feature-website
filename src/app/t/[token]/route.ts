import { NextResponse } from "next/server";
import { rateLimit, publicRoute } from "@/lib/api";
import { sign } from "@/lib/crypto";
import { TABLE_COOKIE, TABLE_TTL } from "@/lib/table-session";
import { resolveQr } from "@/modules/tables";

