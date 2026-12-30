# Restaurant platform

A multi-tenant, white-label restaurant product: public website, online ordering, table QR ordering, live order tracking, admin dashboard and kitchen display. One codebase serves many restaurants, each on its own domain with its own brand and data.

## Requirements
Node.js 20.9 or newer. No database server or Docker is needed for local development: an embedded PostgreSQL (PGlite) is used and seeded on first run.

## Run it
```bash
npm install
npm run dev
```
| Address | What you get |
|---|---|
| http://localhost:3000 | Demo restaurant "Forno Nove" (pizza, dark theme) |
| http://kumo.localhost:3000 | Demo restaurant "Kumo Bowl House" (ramen, light theme) |
| http://localhost:3000/admin | Staff sign in |

Demo accounts: `owner@forno.test`, `kitchen@forno.test`, `owner@kumo.test`. Their password is `SEED_ADMIN_PASSWORD` (default in `.env.example`). `*.localhost` works in Chrome, Edge and Firefox.

To try table ordering: Admin → Tables & QR → **Open** on any table, then order. Keep Admin → Kitchen open in another tab. Scanning with a real phone needs the app reachable on a domain that is registered for the tenant (see Deployment).

## Environment
Copy `.env.example` to `.env.local`.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string. Empty = embedded database in `.data/` |
| `APP_SECRET` | 32+ random characters. Required in production |
| `DEFAULT_TENANT_SLUG` | Tenant shown on plain `localhost` in development |
| `SEED_ADMIN_PASSWORD` | Password for seeded demo accounts |
| `BREVO_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME` | Sends "forgot password" email through Brevo |
| `MAIL_WEBHOOK_URL`, `MAIL_WEBHOOK_TOKEN` | Alternative to Brevo: your own webhook. With neither, development prints the message to the server console |

## Database
The embedded database migrates and seeds itself. Stop the dev server before running these, as it holds the database.

| Command | Effect |
|---|---|
| `npm run db:migrate` | Apply new files in `src/db/migrations` |
| `npm run db:seed` | Load demo data into an empty database |
| `npm run db:reset` | Delete and rebuild the embedded database |

## Opening hours and reservations
Set them in Admin → Settings. Orders are refused outside hours, so a demo restaurant appears closed at night. An embedded database created before this feature uses UTC: change the time zone in Settings or run `npm run db:reset`.

## Staff and passwords
Admin → Staff adds people and gives a one-time link to pass on. Two tasks need the command line (stop the dev server first for the embedded database):
```bash
npx tsx scripts/db.ts add-member <slug> <email> <owner|manager|staff|kitchen>   # existing account, second restaurant
NEW_PASSWORD="a-long-password" npx tsx scripts/db.ts set-password <email>       # locked-out owner
```

## Onboard a restaurant
```bash
OWNER_PASSWORD="a-long-password" npx tsx scripts/db.ts create-tenant bistro "Blue Bistro" bistro.example.com owner@bistro.example.com
```
The owner then signs in on that domain and sets branding, menu, tables and settings. No code changes.

## Checks
```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Deployment
Use a long-running Node server (VPS, Docker host, Railway, Render, Fly) because live updates use server-sent events.

1. Create a PostgreSQL database (Supabase works). Set `DATABASE_URL` to a **direct or session-mode** connection: `LISTEN` does not work through a transaction-mode pooler. The database user must be allowed to create a role (`app_user`).
2. Set `APP_SECRET` and `NODE_ENV=production`.
3. `npm ci && npm run db:migrate && npm run build && npm start`
4. Do **not** run `db:seed` on a real database. Use `create-tenant`.
5. Put a TLS proxy in front that keeps the `Host` header and sets `x-forwarded-for` and `x-forwarded-proto`. Turn off response buffering for `/api/*/stream`.
6. Uploaded images are stored in `.data/uploads`: mount it as a persistent volume, or replace `src/lib/storage.ts` with object storage.

Health check: `GET /health`.

## Documents
Hosting steps are in `docs/DEPLOYMENT.md`.

See `docs/`. Start with `IMPLEMENTATION_PLAN.md` for what is finished and what is not.
