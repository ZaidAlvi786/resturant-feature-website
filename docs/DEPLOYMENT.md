# Deployment

## What the app needs
| Need | Why |
|---|---|
| A Node server that stays running (not serverless functions) | Live order updates use server-sent events and a database `LISTEN` connection |
