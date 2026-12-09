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
