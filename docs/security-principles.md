# Security principles

- Authorise every request server-side from the session. Never trust a client-supplied ID, role or plan.
- Every lookup by ID re-checks ownership.
- Validate all input with Zod. Database access goes through Prisma; no interpolated SQL.
- Secrets stay behind `server-only` modules and are never logged.
- User AI keys: authenticated encryption, with the encryption key outside the database; never returned to the browser, logged or sent to another provider; no user-supplied endpoints.
- Prompts and generated code are untrusted. Generated code never runs on Codo's server or in Codo's origin.
- Quotas are enforced server-side with idempotent, concurrency-safe accounting.
- Public and guest endpoints are rate limited before they ship.
