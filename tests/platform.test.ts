import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { platformQuery, withTenant } from "@/db/client";
import { signIn, staffFromToken } from "@/modules/auth";
import { clock } from "@/lib/clock";
