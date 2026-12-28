# Environment

Local values go in `.env.local` (gitignored). Copy `.env.example`. Variables are validated with Zod when first used.

| Variable                                                    | Scope   | Needed from                     |
| ----------------------------------------------------------- | ------- | ------------------------------- |
| `NEXT_PUBLIC_APP_URL`                                       | browser | Phase 0 (defaults to localhost) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser | Phase 1                         |
| `DATABASE_URL` (pooled), `DIRECT_URL` (migrations)          | server  | Phase 1                         |
| `SUPABASE_SERVICE_ROLE_KEY`                                 | server  | Phase 1                         |

Stripe variables are added with billing.

## Deployment

One Vercel project (`vercel.json`). `pnpm build` runs `prisma generate` first. Set variables per environment in Vercel. Migrations are applied with `pnpm db:deploy`, not during the build. Choose the function region next to the Supabase project. `/design-system` returns 404 when `VERCEL_ENV` is `production`.

## Contact form

`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_NOTIFICATION_EMAIL` (server only). `onboarding@resend.dev` only delivers to the Resend account's own address.

## Supabase settings

- Authentication → URL Configuration: the Site URL, plus `<app url>/auth/callback` for each environment.
- Authentication → Providers: email (with confirmation) and Google.
- Before real users: custom SMTP. The built-in email service is for testing only.

## Component generation

`GROQ_API_KEY` (from console.groq.com) enables managed generation; without it the app reports that generation isn't configured. `GROQ_MODEL` overrides the default `openai/gpt-oss-120b` and must support strict structured output. `GENERATION_MONTHLY_LIMIT` (per user) and `GENERATION_DAILY_LIMIT` (all users, default 90) override the limits. All are server-only.

`BYOK_DAILY_LIMIT` (per user, default 100) caps generations with the user's own key.

## Users' provider keys

`AI_ENCRYPTION_KEYS` (server only) encrypts the API keys users connect, as comma-separated `version:base64` pairs of 32-byte keys. Generate one with `openssl rand -base64 32`, then set `AI_ENCRYPTION_KEYS="1:<value>"`. Without it, connecting a key is refused and managed AI still works.

- Keep it in the hosting platform's secret store, never in the database or the repository. If it is lost, users must enter their keys again.
- Local development and production share one database, so a key saved in one can only be read by the other if both list the same version and value.
- **Rotating:** add a higher version and keep the old one (`"2:<new>,1:<old>"`), deploy everywhere, run `pnpm keys:rotate`, then remove the old version.

## Live provider tests

`pnpm test:live` generates one component with each provider whose key is set: `GROQ_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`. It spends real tokens. A provider is offered to users only after this passes, by setting `verified` in `src/lib/ai-catalog.ts`.
