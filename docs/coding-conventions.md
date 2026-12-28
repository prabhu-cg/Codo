# Coding conventions

- TypeScript strict; no `any` to silence an error. Explicit return types on exports in `lib/`, `server/` and feature modules.
- Validate everything crossing a trust boundary with Zod.
- Server Components by default. No business logic or data access in components; it lives in `features/<name>/`.
- `components/ui/` is presentation only. Add primitives with `pnpm dlx shadcn@latest add <name>`.
- Files are `kebab-case`; functions are verbs.
- Links styled as buttons use `LinkButton`.
- Comment the why, not the what.
- `pnpm format`, `lint` and `typecheck` pass before any commit.
