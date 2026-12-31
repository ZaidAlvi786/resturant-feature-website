# Security

## In place
- Tenant from host; row level security and tenant-inclusive foreign keys underneath.
- Role checks on every staff route; sessions valid only for tenants the user belongs to.
- scrypt password hashes; random session tokens stored hashed; HttpOnly, SameSite=Lax, Secure (production) cookies.
- Origin check on mutating requests; Zod validation; parameterised SQL.
- Server-side pricing; order state machine with row lock; idempotency keys.
- QR codes hold a random revocable token. The table is carried in a signed cookie (4 hours) and rechecked when ordering.
- Order tracking uses an unguessable token and omits phone and address.
- Uploads: managers only, 4 MB, type checked from file bytes, random names.
- Database-backed rate limits on orders, quotes, login, reservations, uploads, QR scans.
- Security headers; audit log of staff changes.
- Password links: random, stored hashed, single use, expiring, carried in the URL fragment so they stay out of server logs.
- A manager-generated link stops working if the account belongs to any other restaurant; managers cannot attach existing accounts.
- "Forgot password" answers the same whether or not the address exists. Links are built only from a registered domain.

## Limits to know before launch
- **A photographed QR code can be used from elsewhere.** Staff confirmation is the control; rotate codes if abused.
- Rate limits key on `x-forwarded-for`: deploy behind a proxy that sets it, or clients share a bucket or can spoof it.
- Upload size is checked after the request is received: also cap body size at the proxy.
- No Content-Security-Policy, MFA or account lockout yet.
- A manager who creates a link can use it themselves before handing it over. It is recorded in the audit log.
- Adding an email that already has an account says so, which reveals that the address exists on the platform.
- Reservation requests hold seats until declined, so false requests can block a time. Rate limiting reduces this, staff must review.
- Errors go to structured console logs only. Connect an error monitor.
- Customer names, phones and addresses are stored with no retention or deletion tooling. Define a policy that meets local privacy law.
- No external security review has been done.
