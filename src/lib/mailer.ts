/** Email integration boundary. Uses Brevo when BREVO_API_KEY and MAIL_FROM (a sender verified in Brevo) are set.
 *  Otherwise MAIL_WEBHOOK_URL may name a service that accepts { to, subject, text } as JSON
