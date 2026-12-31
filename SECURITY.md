# Security

Please do not open a public issue for a vulnerability. Report it privately through the repository's **Security** tab, or contact the maintainer through [their GitHub profile](https://github.com/Humaidi1) if private reporting is unavailable.

Include the affected file, the steps to reproduce and the impact.

## Scope

- **Demo portal:** runs in the browser on seeded data. Sign-in, payments, email and webhooks are simulated, so do not put real credentials or client data in it.
- **`db/supabase-schema.sql`:** a cross-tenant read or write is always in scope.
- **Audit CLI:** a secret that leaks into a report, or a write outside the requested path, is in scope. AV005 is a pattern check. It does not replace a dedicated secret scanner.
