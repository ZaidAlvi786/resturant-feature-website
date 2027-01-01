import { body, publicRoute, rateLimit } from "@/lib/api";
import { signedInResponse } from "@/lib/session-cookie";
import { customerConfirmLink } from "@/lib/links";
import { mailConfigured } from "@/lib/mailer";
import { customerFromToken, sendConfirmation, signUp } from "@/modules/customers";
import { getSettings } from "@/modules/settings";
import { signUpInput } from "@/modules/schemas";

export const POST = publicRoute(async ({ req, tenant }) => {
  await rateLimit(req, "signup", 5, 900);
  const token = await signUp(tenant.id, await body(req, signUpInput));
  if (mailConfigured()) {
    // The account exists either way; "Send again" on the account page covers a failure here.
    try {
      const customer = await customerFromToken(tenant.id, token);
      if (customer) await sendConfirmation(tenant.id, customer, (await getSettings(tenant.id)).name, (link) => customerConfirmLink(req, link));
    } catch (error) { console.error(JSON.stringify({ level: "error", event: "confirmation_failed", error: String(error) })); }
  }
  return signedInResponse(token);
});
