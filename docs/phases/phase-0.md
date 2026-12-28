PHASE 0 — FOUNDATION AND DESIGN SYSTEM

Objective

Create Codo's technical foundation in one repository, faithfully following Doxa.

Implementation prompt

Act as a senior software architect and full-stack engineer.

Inspect the Doxa repository before creating the Codo project.

Read its mandatory design, architecture, security, stack and coding-convention documents.

Create a new Codo GitHub repository.

Implement a Next.js application following Doxa's exact compatible technology versions and project conventions.

Project setup

Configure:

Next.js App Router.

React.

TypeScript strict mode.

Tailwind CSS.

shadcn/ui.

Supabase.

Prisma.

Zod.

React Hook Form.

Vitest.

Playwright.

pnpm.

ESLint.

Prettier.

Project structure

Create a feature-oriented structure.

Suggested starting point:

src/
app/
(marketing)/
(auth)/
(application)/
api/
components/
ui/
branding/
layout/
features/
projects/
generation/
compatibility/
providers/
preview/
exports/
billing/
entitlements/
usage/
lib/
validation/
utils/
constants/
server/
auth/
db/
security/
services/
types/
styles/

prisma/
docs/
tests/
e2e/

Adjust this to Doxa's established structure where appropriate.

Design foundation

Implement:

Doxa-derived tokens.

Codo logo.

Typography.

Light theme.

Warm charcoal dark theme.

Theme toggle.

Buttons.

Inputs.

Selects.

Tabs.

Badges.

Cards.

Drawers.

Dialogs.

Tooltips.

Toasts.

Loading states.

Empty states.

Create a Codo DESIGN.md that documents inherited tokens and Codo-specific workbench components.

Environment and infrastructure

Create:

.env.example.

Environment validation.

Supabase connection.

Prisma configuration.

Logging conventions.

Error handling.

Testing setup.

Deployment configuration.

Never commit real credentials.

Documentation

Create:

README.md.

PRODUCT.md.

DESIGN.md.

docs/architecture.md.

docs/tech-stack.md.

docs/security-principles.md.

docs/environment.md.

docs/project-structure.md.

Acceptance criteria

Local development works.

Production build works.

Doxa design system is faithfully implemented.

Light and dark themes work.

No duplicated design tokens.

Tests run.

No secrets are committed.

Stop after Phase 0.
