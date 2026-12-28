# Environment

Local values go in `.env.local` (gitignored). Copy `.env.example`. Variables are validated with Zod when first used.

| Variable                                                    | Scope   | Needed from                     |
| ----------------------------------------------------------- | ------- | ------------------------------- |
| `NEXT_PUBLIC_APP_URL`                                       | browser | Phase 0 (defaults to localhost) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser | Phase 1                         |
| `DATABASE_URL` (pooled), `DIRECT_URL` (migrations)          | server  | Phase 1                         |
| `SUPABASE_SERVICE_ROLE_KEY`                                 | server  | Phase 1                         |

AI, encryption and Stripe variables are added in their phases.
