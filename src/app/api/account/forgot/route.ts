import { accountLimit, body, publicRoute, rateLimit } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { mailConfigured } from "@/lib/mailer";
import { customerResetLink } from "@/lib/links";
import { requestCustomerReset } from "@/modules/customers";
import { forgotInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "customer-forgot", 5, 900);
  const { email } = await body(req, forgotInput);
  if (!mailConfigured()) throw new AppError("mail_unavailable", "Password emails aren’t set up yet. Please ask the restaurant.", 503);
  await accountLimit(`customer-forgot:${tenant.id}`, email, 3, 3600);
  await requestCustomerReset(tenant.id, email, (token) => customerResetLink(req, token));
});
