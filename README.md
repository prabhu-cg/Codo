# Codo

Build components. Your way. An AI-powered generator of reusable, configurable and exportable UI components.

**Status:** Phase 1 (marketing site, authentication, app shell and projects), awaiting review. Component generation and billing are not built yet.

## Local setup

```bash
pnpm install
pnpm dev
```

Copy `.env.example` to `.env.local` and fill it in ([`docs/environment.md`](docs/environment.md)), then run `pnpm db:deploy` once. The marketing pages work without credentials; accounts do not.

`pnpm test:e2e` uses the configured Supabase project: it creates temporary `e2e-…@example.com` users and deletes them. Run it against a development project, not production.

## Scripts

`pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm test:e2e` · `pnpm build` · `pnpm format`

## Docs

- [`docs/product-brief.md`](docs/product-brief.md): master product brief
- [`docs/phase-plan.md`](docs/phase-plan.md): phases and gates (specs in `docs/phases/`)
- [`DESIGN.md`](DESIGN.md): design rules
- [`docs/architecture.md`](docs/architecture.md), [`docs/tech-stack.md`](docs/tech-stack.md), [`docs/coding-conventions.md`](docs/coding-conventions.md), [`docs/security-principles.md`](docs/security-principles.md), [`docs/environment.md`](docs/environment.md), [`docs/project-structure.md`](docs/project-structure.md)
