import { accountLimit, publicRoute, rateLimit } from "@/lib/api";
import { currentCustomer } from "@/lib/customer-session";
import { AppError } from "@/lib/errors";
import { customerConfirmLink } from "@/lib/links";
import { mailConfigured } from "@/lib/mailer";
import { sendConfirmation } from "@/modules/customers";
import { getSettings } from "@/modules/settings";

/** "Send again", for the signed-in customer's own address only. */
export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "confirm-send", 5, 900);
  const customer = await currentCustomer(tenant.id);
  if (!customer) throw new AppError("unauthorized", "Please sign in.", 401);
  if (!mailConfigured()) throw new AppError("mail_unavailable", "Email isn’t set up yet. Please try later.", 503);
  await accountLimit(`confirm:${tenant.id}`, customer.email, 3, 3600);
  await sendConfirmation(tenant.id, customer, (await getSettings(tenant.id)).name, (token) => customerConfirmLink(req, token));
});
