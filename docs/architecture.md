# Architecture

One Next.js application and one Postgres database: a modular monolith holding the marketing site, authentication and product. Feature modules live in `src/features/`.

## Routes

`src/app/(marketing)/` is public. `(auth)/`, `(application)/app/` and `api/` are added with the phases that need them. Protected routes are under `/app` only.

## Request flow

- Server Components read data.
- Server Actions handle mutations from Codo's UI.
- Route Handlers are for webhooks, streaming (generation) and external clients.

## Boundaries to keep

- **Component specification:** a framework-independent description of a component. Adapters turn it into code for a chosen framework, CSS framework and library.
- **Compatibility registry:** versioned data and pure functions decide what combinations are allowed. AI never decides this.
- **AI gateway:** server-only, one provider interface. The generator does not know whether a call uses a managed key or the user's own.
- **Entitlements:** one service, backed by database plan rows and a usage ledger.
- **Preview:** generated code is untrusted. It runs in a sandboxed iframe without `allow-same-origin`, under its own restrictive CSP, with no access to Codo's cookies, storage or APIs. Whether this needs a separate origin is decided in Phase 4.

## Errors and logging

- `app/error.tsx` and `app/global-error.tsx` catch render errors and show only the digest, never the message.
- Server Actions return typed, user-safe results for expected failures; they throw only for unexpected ones.
- Log on the server with `logger` from `src/server/logger.ts`: a dotted event name plus context. Sensitive-looking keys are redacted, but error messages are not, so never put secrets in them.
