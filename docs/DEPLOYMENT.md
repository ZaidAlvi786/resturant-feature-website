# Deployment

## Vercel with Supabase
Vercel runs the app; Supabase provides the database, photo storage and live updates. Vercel's free Hobby plan is for non-commercial use, so a real restaurant needs a paid plan.

### 1. Supabase
Create a project for the live site. From it, collect:

| Value | Where |
|---|---|
| Connection string | **Connect**, then **Transaction pooler** (port `6543`). Put your password in it |
| Project URL | Project settings, Data API |
| Publishable key and secret key | Project settings, API keys |

### 2. Vercel
Import the GitHub repository, then add these environment variables **before** the first deployment:

| Variable | Value |
|---|---|
| `DATABASE_URL` | The transaction pooler string |
| `APP_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SECRET_KEY` | Secret key. Server only |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `BREVO_API_KEY`, `MAIL_FROM` | For "forgot password" email |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Online card payment. The webhook points at `/api/payments/stripe` |

A production deployment runs `vercel-build`, which applies migrations and creates the private `menu-photos` bucket. Preview deployments leave the database alone, so give them no production variables.

Choose a Vercel function region close to your Supabase region.

### 3. Your restaurant
From your computer, in PowerShell, with the live connection string:
```powershell
$env:DATABASE_URL = "paste the connection string here"
$env:OWNER_PASSWORD = "a-long-password"
npx tsx scripts/db.ts create-tenant bistro "Blue Bistro" your-project.vercel.app owner@example.com
```
Add your own domain later with `add-domain`. Close that PowerShell window afterwards. Then open `/health`, sign in at `/admin`, and print QR codes only once the final domain is set.

### Checking the keys first
Put `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SUPABASE_PUBLISHABLE_KEY` of a test project in `.env.test.local` and run `npm run check:supabase`.

## Other hosting (a server that stays running)
Without the `SUPABASE_` variables the app keeps photos on its own disk and streams live updates itself. The rest of this page covers that.

## What the app needs
| Need | Why |
|---|---|
| A Node server that stays running (not serverless functions) | Live order updates use server-sent events and a database `LISTEN` connection |
| PostgreSQL, with a direct or session-mode connection | `LISTEN` does not work through a transaction-mode pooler |
| A database user that may create roles | The first migration creates `app_user`, which enforces tenant isolation |
| A persistent disk at `.data/uploads` | Uploaded menu photos are files. Without the disk they vanish on each redeploy |
| One domain or subdomain per restaurant | The restaurant is chosen from the host name |
| HTTPS | Staff and table cookies are only sent over HTTPS in production |

Run **one app instance** while photos are on a local disk. For more, move `src/lib/storage.ts` to object storage.

## Where to host
| Option | Suits | Trade-off |
|---|---|---|
| Railway or Render | Fastest start: deploy from a Git repository using the `Dockerfile`, database in the same dashboard | Persistent disk and always-on service need a paid plan |
| Fly.io | Running close to customers | Configured mostly from the command line |
| Your own VPS | Lowest running cost, full control | You handle updates, TLS and backups |

Check each provider's current prices and limits before choosing. For Vercel, see the section above.

## Environment variables
| Variable | Value |
|---|---|
| `DATABASE_URL` | Required. `postgres://user:password@host:5432/dbname`, plus the SSL options your provider gives |
| `APP_SECRET` | Required. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `TRUSTED_PROXY_HOPS` | `1` behind one proxy (default); `2` with a CDN in front of the host |
| `DATABASE_POOL_MAX` | Optional, default 10 |
| `BREVO_API_KEY`, `MAIL_FROM` | For "forgot password" email. See below. `MAIL_FROM_NAME` is optional |
| `MAIL_WEBHOOK_URL`, `MAIL_WEBHOOK_TOKEN` | Only if you use your own mail webhook instead of Brevo |

Set them in the host's dashboard. Never commit them.

## Email with Brevo
1. Create a Brevo account and verify the sender address you will send from (authenticate your domain too, if you have one).
2. Create an API key (Settings, SMTP & API, API keys). It is not the SMTP password.
3. Set `BREVO_API_KEY` and `MAIL_FROM`. Keep the key private.
4. Use "Forgot password" for a staff account with a real inbox, and check the spam folder. If nothing arrives, the server log has a `mail_failed` entry with Brevo's reason. Brevo can also block unknown server addresses: see its security settings for authorised IPs.

## First deployment
1. Create the database and set the variables.
2. Deploy the `Dockerfile`. It builds, applies migrations, then starts. Without Docker: `npm ci && npm run build && npm run db:migrate && npm start`, with `NODE_ENV=production`.
3. Attach the persistent disk at `/app/.data/uploads`. The container runs as the `node` user: if uploads fail with a permission error, give that user ownership of the disk.
4. Point the health check at `/health`.
5. Create your restaurant from the host's shell:
   ```bash
   OWNER_PASSWORD="a-long-password" npx tsx scripts/db.ts create-tenant bistro "Blue Bistro" bistro.example.com owner@bistro.example.com
   ```
   To also answer on the address the host gives you:
   ```bash
   npx tsx scripts/db.ts add-domain bistro your-app.up.railway.app
   ```
6. Sign in at `/admin`, then set hours, time zone, menu, photos and tables. **Print QR codes only after the final domain is in place**, because each code contains it.

Do not run `db:seed` on a live database. For a demo or staging site it is allowed with your own `SEED_ADMIN_PASSWORD`.

## Behind your own proxy
Keep the `Host` header, set `x-forwarded-for` and `x-forwarded-proto`, and turn off buffering for `/api/*/stream`.

## Backups
Turn on the database provider's automatic backups and copy `.data/uploads` on a schedule. Try a restore once before relying on them.

## Test against a real PostgreSQL
Create a second, **empty** database used only for testing, put its connection string in `.env.test.local` as `TEST_DATABASE_URL`, then run:
```powershell
npm run test:db
```
It applies the migrations, loads demo data and runs the tests. It refuses a database that already has tables, so make a fresh one for each run and delete it afterwards. This works with a hosted database; no Docker is needed.

## Before going live
- Replace placeholder prices, descriptions, allergens, addresses and photos.
- Scan a printed QR code with a phone and place an order.
- Check the kitchen screen and its alert sound on the device the kitchen will use.
- There is no online payment yet: customers pay at the restaurant or on delivery.
