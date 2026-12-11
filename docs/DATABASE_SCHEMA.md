# Database schema

Source of truth: `src/db/migrations/` (`001_init`, `002_hours_capacity`, `003_staff_passwords`).

| Group | Tables |
|---|---|
| Platform | tenants, tenant_domains, users, memberships, sessions, password_tokens, rate_limits |
| Restaurant | restaurant_settings, reviews |
