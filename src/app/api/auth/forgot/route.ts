import { accountLimit, body, publicRoute, rateLimit } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { passwordLink } from "@/lib/links";
import { mailConfigured } from "@/lib/mailer";
import { forgotInput } from "@/modules/schemas";
import { requestReset } from "@/modules/staff";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "forgot", 5, 900);
  const { email } = await body(req, forgotInput);
  if (!mailConfigured()) throw new AppError("mail_unavailable", "Email isn't set up yet. Ask a manager for a reset link.", 503);
  await accountLimit(`forgot:${tenant.id}`, email, 3, 3600);
  await requestReset(tenant.id, email, (token) => passwordLink(req, token));
});
