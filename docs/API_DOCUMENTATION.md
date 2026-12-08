# API

The restaurant is taken from the request host. Responses are `{ "ok": true, "data": … }` or `{ "ok": false, "error": { "code", "message" } }`. Bodies are JSON validated with Zod (`src/modules/schemas.ts`). Money is in minor units.

## Public
| Method and path | Body | Notes |
|---|---|---|
| POST `/api/quote` | `type, lines[], promoCode?` | Server-priced totals |
| POST `/api/orders` | quote fields + `idempotencyKey, customerName?, customerPhone?, deliveryAddress?, notes?` | Returns `number, trackingToken`. Dine-in table comes from the QR cookie |
| GET `/api/orders/{token}` | | Order, items, history |
| GET `/api/orders/{token}/stream` | | SSE |
| POST `/api/orders/{token}/cancel` | | Only while pending |
| GET `/api/reservations/availability?date&guests` | | `slots: [{ time, available }], maxParty` |
| POST `/api/reservations` | `name, phone, date, time, guests, note?` | 409 if closed, full or too large |
| GET `/t/{qrToken}` | | Sets table cookie, redirects to the menu |

A line is `{ itemId, variantId?, addOnIds[], quantity, notes? }`.

## Staff (session cookie)
`POST /api/auth/login` `{ email, password }`, `POST /api/auth/logout`.

Without a session: `POST /api/auth/forgot` `{ email }`, `POST /api/auth/set-password` `{ token, password }`.

| Path (under `/api/admin`) | Methods | Roles |
|---|---|---|
| `overview` | GET | owner, manager, staff |
| `orders?status&type&from&to&open` | GET | all (kitchen: open queue only) |
| `orders/{id}` | PATCH `{ status, reason?, estimatedMinutes? }` | all, limited by state machine |
| `stream` | GET (SSE) | all |
| `menu` | GET; POST | GET: staff and up. POST: managers |
| `menu/{id}` | PUT; PATCH `{ available?, featured?, archived? }` | PUT: managers. Staff may only change `available` |
| `categories` | POST | managers |
| `upload` | POST multipart `file` | managers. Served at `/api/uploads/{name}` |
| `tables` | GET; POST | POST: managers |
| `tables/{id}` | PATCH `{ action: enable, disable, rotate or archive }` | managers |
| `tables/{id}/qr?format=png&download` | GET | staff and up |
| `reservations` | GET; PATCH `{ id, status }` | staff and up |
| `promotions` | GET; POST; PATCH `{ id, active }` | managers |
| `analytics?days=1..90` | GET | managers |
| `settings` | GET; PUT | managers |
| `staff` | GET; POST `{ email, name, role }` returns `{ link }` | managers |
| `staff/{id}` | PATCH `{ role }`; DELETE | managers, limited by the target's role |
| `staff/{id}/reset` | POST returns `{ link }` | managers, limited by the target's role |
| `account/password` | POST `{ current, password }` | all |
