# Architecture

One Next.js application and one Postgres database: a modular monolith holding the marketing site, authentication and product. Feature modules live in `src/features/`.

## Routes

`src/app/(marketing)/` is public and static. `(auth)/` holds sign-in flows, `auth/callback` exchanges email and Google codes, and `(application)/app/` is protected. `api/` is added when something needs it.

## Request flow

- Server Components read data.
- Server Actions handle mutations from Codo's UI.
- Route Handlers are for webhooks, streaming (generation) and external clients.

## Boundaries to keep

- **Component specification:** a framework-independent description of a component. Adapters turn it into code for a chosen framework, CSS framework and library.
- **Compatibility registry:** versioned data and pure functions decide what combinations are allowed. AI never decides this.
- **AI gateway:** server-only, one provider interface. The generator does not know whether a call uses a managed key or the user's own.
- **Entitlements:** one service, backed by database plan rows and a usage ledger.
- **Preview:** generated code is untrusted. It runs in a sandboxed iframe without `allow-same-origin`, under its own restrictive CSP, with no access to Codo's cookies, storage or APIs. The frame is `public/preview/frame.html`; its policy is in `next.config.ts`. An opaque origin is enough, so no second domain is needed.

## Errors and logging

- `app/error.tsx` and `app/global-error.tsx` catch render errors and show only the digest, never the message.
- Server Actions return typed, user-safe results for expected failures; they throw only for unexpected ones.
- Log on the server with `logger` from `src/server/logger.ts`: a dotted event name plus context. Sensitive-looking keys are redacted, but error messages are not, so never put secrets in them.

## Authorisation and data access

- `src/proxy.ts` refreshes sessions and redirects signed-out visitors, keeping the destination in `next`. It is a convenience only.
- Every protected query and action calls `requireUser()` and filters by the session's user ID. A record owned by someone else is indistinguishable from a missing one.
- All tables have Row Level Security enabled with no policies, and grants to `anon` and `authenticated` revoked, so the Supabase Data API exposes nothing. Keep this in every migration that adds a table.
- Database triggers on `auth.users` create and delete the matching `profiles` row.
- Public endpoints that cost something (the contact form) go through `withinRateLimit`.

## Migrations

Generate SQL with `prisma migrate diff`, add Row Level Security by hand, then apply with `pnpm db:deploy`. Do not run `prisma migrate reset` against a shared database.

## Component generation

Prompt → `parsePrompt` → AI interpretation and specification → Zod schema → normalise → `validateSpec` → framework and CSS adapters → Prettier → build check → saved. Code in `src/features/generation/`, orchestrated by `orchestrator.ts`, served by `POST /api/generate` as newline-delimited JSON.

- **AI returns a specification, never code.** Adapters compile it deterministically, so output is repeatable and AI text cannot become executable code. The limit: only what the specification can express is buildable. Anything else is reported as unsupported.
- **Specification** (`spec.ts`) is versioned. Elements are a flat list linked by `parent`. Changing its shape incompatibly means a new `SPEC_VERSION`.
- **Providers** implement `AIProvider` (`src/server/ai/`). Vendor formats and errors stay inside the provider file.
- **Adapters** (`adapters/`): `registry.ts` decides which stacks exist. Today: React (TypeScript or JavaScript), Tailwind CSS, no component library.
- **Build check** at request time parses the output and allows only declared imports. Type-checking, rendering and interaction of adapter output run in the tests. Generated code is never executed by the server; it runs only in the preview frame.
- **Usage** (refinements count too): `generations` rows are reserved under a per-user database lock before the AI is called. Successful ones count against the monthly allowance. Per-user per-minute and total daily limits protect the provider account.

## Component workbench

Code in `src/features/workbench/`, the frame's script in `src/preview-runtime/`. `pnpm assets` (part of `dev` and `build`) bundles that script and copies Monaco into `public/`, so nothing loads from a CDN.

- **Preview**: the workbench posts code and prop values to the frame; the frame compiles with Sucrase, renders with its own React and Tailwind, and reports back. Messages from it are validated and only shown as text.
- **States**: hover, focus and active add the important form of the matching classes; loading, error, success, selected and empty use the props, variants and state the component declares.
- **Versions** are immutable. A component points at its current one; unsaved edits autosave to `draft`. Restore and accepting a refinement move the pointer after saving any draft. A `revision` counter stops a stale tab overwriting.
- **Refinement** (`POST /api/refine`): the AI returns changes to the specification (`patch.ts`), which the application applies, validates and compiles. It adds a version without making it current. Hand edits are not merged into it.
- **Older generations** become components the first time their owner lists or opens them.
