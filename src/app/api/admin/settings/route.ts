import { body, managers, staffRoute } from "@/lib/api";
import { settingsInput } from "@/modules/schemas";
import { getSettings, updateSettings } from "@/modules/settings";

export const GET = staffRoute(managers, ({ tenant }) => getSettings(tenant.id));
export const PUT = staffRoute(managers, async ({ req, tenant, staff }) => updateSettings(tenant.id, staff.userId, await body(req, settingsInput)));
