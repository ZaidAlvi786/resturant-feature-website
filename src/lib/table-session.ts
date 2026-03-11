import { cookies } from "next/headers";
import { resolveQr } from "@/modules/tables";
import { platformQuery } from "@/db/client";
import { unsign } from "./crypto";
