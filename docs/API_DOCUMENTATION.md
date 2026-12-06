# API

The restaurant is taken from the request host. Responses are `{ "ok": true, "data": … }` or `{ "ok": false, "error": { "code", "message" } }`. Bodies are JSON validated with Zod (`src/modules/schemas.ts`). Money is in minor units.

## Public
| Method and path | Body | Notes |
|---|---|---|
| POST `/api/quote` | `type, lines[], promoCode?` | Server-priced totals |
