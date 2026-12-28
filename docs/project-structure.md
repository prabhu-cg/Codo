# Project structure

```
src/
  app/          routes; (marketing)/ is the public site
  components/   brand/, ui/ (shadcn primitives), shared components
  features/     domain modules (added from Phase 1)
  lib/          reusable code safe for client or server; env/ validation
  server/       server-only code: db, privileged Supabase clients
prisma/         schema and migrations
public/brand/   logo files
e2e/            Playwright specs
docs/           brief, plan and engineering docs
```
