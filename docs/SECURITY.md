# Security

## In place
- Tenant from host; row level security and tenant-inclusive foreign keys underneath.
- Role checks on every staff route; sessions valid only for tenants the user belongs to.
- scrypt password hashes; random session tokens stored hashed; HttpOnly, SameSite=Lax, Secure (production) cookies.
- Origin check on mutating requests; Zod validation; parameterised SQL.
- Server-side pricing; order state machine with row lock; idempotency keys.
