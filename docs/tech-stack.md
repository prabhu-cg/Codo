# Tech stack

Mirrors Doxa; dependency versions were resolved from Doxa's lockfile.

Next.js 16 App Router, React 19, TypeScript (strict), Tailwind CSS 4, shadcn/ui (`base-nova` on Base UI), Supabase (Postgres, Auth), Prisma `7.10.0` (pinned), Zod, React Hook Form, Stripe, Vitest, Playwright, pnpm, Vercel.

Do not add a second database, ORM, auth system or styling framework for Codo's own interface. Bootstrap, Material UI and Chakra UI are targets for generated output only.

Dropped from Doxa until needed: Tiptap and Resend.

`vercel.json` (Doxa pins region `dub1`) is not copied; choose the region next to the Supabase project's.
