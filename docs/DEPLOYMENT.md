# Deployment

## What the app needs
| Need | Why |
|---|---|
| A Node server that stays running (not serverless functions) | Live order updates use server-sent events and a database `LISTEN` connection |
| PostgreSQL, with a direct or session-mode connection | `LISTEN` does not work through a transaction-mode pooler |
| A database user that may create roles | The first migration creates `app_user`, which enforces tenant isolation |
