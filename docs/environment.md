# Environment

Local values go in `.env.local` (gitignored). Copy `.env.example`. Variables are validated with Zod when first used.

| Variable                                                    | Scope   | Needed from                     |
| ----------------------------------------------------------- | ------- | ------------------------------- |
| `NEXT_PUBLIC_APP_URL`                                       | browser | Phase 0 (defaults to localhost) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser | Phase 1                         |
| `DATABASE_URL` (pooled), `DIRECT_URL` (migrations)          | server  | Phase 1                         |
| `SUPABASE_SERVICE_ROLE_KEY`                                 | server  | Phase 1                         |

AI, encryption and Stripe variables are added in their phases.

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
