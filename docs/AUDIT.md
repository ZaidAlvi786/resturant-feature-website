# Audit, 31 December 2026

## Speed
| Finding | Status |
|---|---|
| Every page view read settings and menu from the database | Fixed: cached 60 s, cleared by any staff change (`src/lib/cached.ts`) |
| Home page downloaded 1.6 MB on first view | Fixed: about 0.6 MB (builder art loads on scroll, photos resized) |
| Menu thumbnails loaded full 1000 px photos | Fixed: Next.js image optimiser for bundled photos |
| Static images revalidated on every visit | Fixed: cached one day, then served stale while refreshing |
| Ingredient layers 8.4 MB in total | Fixed: recompressed to 6.2 MB |
| Live pages re-fetched on connect, in hidden tabs and after the order finished | Fixed |
| A price request per tap on + at checkout | Fixed: waits 250 ms |
| Vercel functions run in US East (`iad1`) | **Open**: set the function region next to the Supabase region |
| Uploaded photos are served at full size through the app | Open: resize on upload |
| The menu is read with six queries | Open: low priority now that it is cached |

## Security
| Finding | Status |
|---|---|
| Private API answers were marked `public` | Fixed: `private, no-store` |
| No Content Security Policy | Fixed. Inline scripts are still allowed; nonces would make every page slower to build |
| Rate limit rows were never removed | Fixed |
| SQL parameters, tenant row-level security, scrypt passwords, signed httpOnly cookies, origin check, upload type check, webhook signature | Checked, no change |
| Demo staff, kitchen and owner accounts share one password | **Open**: change before real use |
| `/burger-demo` is public | Open: delete when no longer wanted |
| Sign-in limit is per address only | Open |

## Code and architecture
- Modules hold the business rules; routes stay thin; prices are computed only on the server. Keep this.
- Shared controls are in `src/components/ui`. Use them instead of raw `button`, `select` or checkboxes.
- No automated browser tests: the screens are only checked by hand.

## Feature ideas
1. Reorder from a previous order, and "your usual".
2. Upsells in the cart ("add fries and a drink"), with meal deals.
3. Order-ready alerts by browser notification or SMS.
4. Call the waiter and split the bill from the table page.
5. Reviews after an order, shown on the menu.
6. Loyalty stamps tied to a phone number.
7. Scheduled pickup times and a kitchen load limit.
8. Installable app (PWA) with the menu available offline.
9. Second language and currency per restaurant.
10. Receipts by email.
