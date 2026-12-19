# Implementation status (30 December 2026)

## Built
Public site; menu with search and filters; item sheet; live pizza and ramen builder; cart and checkout; table QR ordering; live tracking; staff sign-in with roles; overview; orders; kitchen display with sound; menu editing and photo upload; tables and QR download and print; reservations; promotions (percent, fixed, buy one get one); opening hours and reservation capacity enforcement; staff management, invitations and password reset; analytics; settings and branding; multi-tenant isolation and command-line onboarding.

## Verified
- Type check, lint (no errors), 22 tests covering isolation, pricing, promotions, duplicate submission, QR revocation, state machine, opening hours, seat capacity, staff permissions and password links, production build.
- By hand in a browser: QR scan → builder → order → kitchen alert → accept and cook → live tracker; second tenant; admin overview, analytics, saving a menu item and settings.
- **Not verified:** production PostgreSQL (`pg` driver path), a physical phone scan, delivery and pickup checkout in the browser, image upload in the browser, printing, sound, tablet layouts.

## Not built yet
| Area | Gap |
|---|---|
| Reservations | Capacity is counted in seats, not assigned to specific tables. Requests hold seats until staff decline them |
| Customers | No accounts, saved addresses, favourites or reorder |
| Staff | Invite and reset links are handed over by the manager. No MFA. An existing account joins a second restaurant only from the command line |
| Email | "Forgot password" needs Brevo (or a mail webhook) configured in production; no real email sent yet |
| Payments | No gateway |
| Notifications | Dashboard only. No WhatsApp, email or SMS; customers are not told of reservation decisions |
| Menu | Categories can be added but not renamed, reordered or removed |
| Promotions | No start date field |
| Domains | Extra domains need SQL |
| Delivery | Flat fee; no zones or minimums |
| Kitchen | No station filtering |
| Quality | No automated browser tests, CSP or error monitoring |

## Next, in order
1. Production database run and deployment. Files and steps are ready (DEPLOYMENT.md, Dockerfile); not yet run on a real PostgreSQL or host.
2. Payments.
3. Customer notifications and accounts.
4. Automated browser tests.
