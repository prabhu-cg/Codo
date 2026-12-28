# Project structure

```
src/
  app/          routes: (marketing)/, (auth)/, (application)/, auth/, design-system/
  proxy.ts      session refresh and early redirects
  components/   ui/ (primitives), branding/, layout/, shared components
  features/     domain modules, one folder per domain
  lib/          code safe for client or server; env/ validation
  server/       server-only: db, logger, privileged Supabase clients
prisma/         schema and migrations
public/brand/   logo files
e2e/            Playwright specs
docs/           brief, phase specs, plan and engineering docs
```

## Differences from the Phase 0 suggested structure

Doxa's conventions win where they differ:

- Styles live in `src/app/globals.css`; there is no `src/styles/`.
- Unit tests sit next to their code; there is no `tests/`.
- `lib/utils.ts` and `server/db.ts` are files until they need to be folders.
- `api/`, `server/auth/`, `server/security/`, `types/`, `lib/validation/`, `lib/constants/` and feature folders are created by the phase that first needs them, not left empty.
