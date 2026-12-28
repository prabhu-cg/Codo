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
- **Preview:** generated code is untrusted. It runs in a sandboxed iframe without `allow-same-origin`, under its own restrictive CSP, with no access to Codo's cookies, storage or APIs. There is one frame per supported stack in `public/preview/`, built by `pnpm assets`; their shared policy is in `next.config.ts`. An opaque origin is enough, so no second domain is needed.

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
- **Adapters** (`adapters/`): one each for the framework, CSS framework, component library and language. `registry.ts` maps ids to them; what may be combined is decided by the compatibility registry.
- **Build check** at request time parses the output and allows only declared imports. Type-checking, rendering and interaction of adapter output run in the tests. Generated code is never executed by the server; it runs only in the preview frame.
- **Usage** (refinements count too): `generations` rows are reserved under a per-user database lock before the AI is called, and record provider, model, mode, tokens, estimated cost, duration and outcome. Successful managed ones count against the monthly allowance. Per-user limits (per minute, two at once, own-key per day) and a total daily limit for managed AI bound the load.

## AI gateway and users' keys

- `openGateway(userId)` (`src/server/ai/gateway.ts`) resolves provider, model and key from the database. A request cannot choose them, and a chosen provider never falls back to managed AI.
- `src/lib/ai-catalog.ts` lists providers, models and prices. A provider is offered only when `verified` (see `pnpm test:live`).
- Keys are sealed with AES-256-GCM (`credentials.ts`), bound to their owner and provider, under versioned keys from the environment. Queries for the UI never select the ciphertext.
- Server Actions in `src/features/providers/` address rows by the session's user ID only; no row ID is accepted from the browser.
- Provider endpoints are fixed in code. Error bodies are reduced to a code, because they can echo parts of a key.

## Component workbench

Code in `src/features/workbench/`, the frame's script in `src/preview-runtime/`. `pnpm assets` (part of `dev` and `build`) bundles that script and copies Monaco into `public/`, so nothing loads from a CDN.

- **Preview**: the workbench posts code and prop values to the frame; the frame compiles with Sucrase, renders with its own React and Tailwind, and reports back. Messages from it are validated and only shown as text.
- **States**: hover, focus and active rewrite the loaded style rules so they also match an attribute; loading, error, success, selected and empty use the props, variants and state the component declares.
- **Versions** are immutable. A component points at its current one; unsaved edits autosave to `draft`. Restore and accepting a refinement move the pointer after saving any draft. A `revision` counter stops a stale tab overwriting.
- **Refinement** (`POST /api/refine`): the AI returns changes to the specification (`patch.ts`), which the application applies, validates and compiles. It adds a version without making it current. Hand edits are not merged into it.
- **Older generations** become components the first time their owner lists or opens them.

## Stacks and export

- **Compatibility registry** (`src/features/compatibility/registry.ts`): data and pure functions, used by the configuration screen and checked again on the server. Every CSS framework and library pairing has a verdict; a supported one must pass `stacks.test.ts` (type-check, render, bundle, both languages).
- **Styling ownership**: with a CSS framework and a component library together, the framework owns layout (`adapters/layout.ts`) and the library owns the rest. Tailwind with Material UI puts Material UI in a CSS layer below Tailwind's utilities.
- **Adding a choice**: an adapter, a registry entry, its modules in a preview entry (`src/preview-runtime/entries/`) and type bundle (`types-bundle.mjs`), and the tests. Without all of these it stays unsupported. `integrations.ts` describes future custom integrations as data only; nothing installs or runs from it.
- **Export** (`src/features/export/`): builds the package from the specification, the registry and the code as it stands; the browser zips it. Exports cost no allowance.
- **Quality checks** (`src/features/validation/`): the server parses, checks imports and type-checks against a bundle of declarations (`src/generated/type-bundle.json`) without running the code; the preview frame renders it, runs axe in both themes and measures overflow at 390px. "Production-ready" is shown only when all seven pass for the code on screen. The browser half is the user's own report about their own code; nothing on the server trusts it.
