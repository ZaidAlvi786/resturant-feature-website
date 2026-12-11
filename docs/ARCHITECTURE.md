# Architecture

A modular monolith: Next.js (App Router), React, TypeScript, Tailwind, Framer Motion, PostgreSQL.

```
Browser ──HTTP──▶ Route handlers / server components ──▶ modules/* ──▶ db/client ──▶ PostgreSQL
   ▲                                                        │
   └───────────── SSE ◀── events hub ◀── LISTEN ◀── pg_notify (on commit)
```

## Layout
| Path | Contents |
|---|---|
| `src/app` | Pages (`(site)`, `admin`) and REST routes (`api`, `t/[token]`) |
| `src/modules` | Business logic by feature. No HTTP, no React |
| `src/db` | Driver, migrations, seed and tenant onboarding |
| `src/lib` | API wrapper, crypto, storage, money, client hooks |
| `src/components` | UI: `art`, `menu`, `cart`, `site`, `admin` |

## Decisions and trade-offs
| Decision | Why | Cost |
|---|---|---|
| Hand-written SQL, no ORM | Row level security, composite keys and locks stay explicit | Result types are declared by hand |
| PGlite locally, `pg` in production | Real PostgreSQL semantics with zero setup; tests run RLS for real | PGlite is single-process |
| SSE over `LISTEN/NOTIFY` instead of Supabase Realtime | Authorisation stays in one place; works on any Postgres | Needs a long-running server, not short serverless functions |
| Events carry only "something changed" | A stream can never leak data; clients refetch through authorised routes | One extra request per change |
| Own session auth (scrypt, hashed tokens) | Tenant membership is checked on every request; portable | No MFA; email delivery is ours to configure. A managed provider is a reasonable swap |
| Tenant from `Host` header only | Clients cannot choose a tenant | Each restaurant needs a registered domain |

## Tenancy
`tenant_domains` maps host → tenant. Every tenant query runs inside `withTenant`, a transaction that switches to the `app_user` role and sets `app.tenant_id`; row level security does the rest. Platform tables (users, sessions, tenants) are unreadable by `app_user`. Only tenant resolution, authentication, QR lookup and rate limiting use `platformQuery`.

## Dish artwork
`components/art/DishArt.tsx` draws dishes from layer strings such as `pizza|sauce:tomato|top:basil`. Menu options carry a `layer`, so the builder, cards and thumbnails share one renderer. Uploaded photos replace the illustration on cards and the item sheet. Builder pages stay illustrated.

## Extension points
- **Email**: `lib/mailer.ts` sends through Brevo, or posts to `MAIL_WEBHOOK_URL`.
- **Payments**: `payments` table exists. Add a provider module that creates a hosted checkout and updates the table from a verified webhook.
- **WhatsApp, email, SMS**: `notifications` rows are written with `channel` and `delivered_at`. Add a worker that delivers them.
- **Preparation stations**: `menu_categories.station` is stored, not yet used by the kitchen screen.
- **Object storage**: replace the two functions in `lib/storage.ts`.
