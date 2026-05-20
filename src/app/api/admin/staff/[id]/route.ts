import { z } from "zod";
import { body, managers, staffRoute } from "@/lib/api";
import { roleInput } from "@/modules/schemas";
import { changeRole, removeMember } from "@/modules/staff";

export const PATCH = staffRoute(managers, async ({ req, tenant, staff, params }) =>
