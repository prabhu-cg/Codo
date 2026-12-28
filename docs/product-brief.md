Product: Codo
Tagline: Build components. Your way.
Category: AI-powered reusable UI component generation platform.
Development approach: Phase-gated, production-first implementation.
Repository: One GitHub repository.
Application: One Next.js application containing the marketing website, authentication and product.

PART A — MASTER PRODUCT BRIEF

A1. Product vision

Build Codo, a web-based platform that transforms natural-language prompts into reusable, configurable, interactive and exportable UI components.

Codo must go beyond basic AI code generation.

It must generate components that users can:

Preview interactively.

Configure through properties.

Customise through variants.

Test through different states.

Inspect across responsive breakpoints.

Refine through natural-language instructions.

Edit through a code editor.

Validate for compatibility and quality.

Export with dependencies and documentation.

Reuse in existing projects.

Codo should support both independent components and, eventually, design-system-connected components.

Build independent component generation first. Add design-system import and integration in a later phase.

A2. Target users

UX/UI designers.

Frontend developers.

Product designers.

Design-system teams.

Freelancers.

Agencies.

Independent developers.

Small product teams.

A3. Product positioning

Codo is not a full website builder or application builder.

It focuses on generating individual, reusable UI components that fit into existing development projects.

Core positioning:

"Turn your ideas into reusable components. Choose your stack, customise every detail and export code that's ready to work in your project."

A4. Core differentiators

Prompt-to-component generation.

Universal component specification.

Framework-independent generation architecture.

Technology selection.

Separate CSS framework and component library configuration.

Deterministic compatibility validation.

Interactive live preview.

Properties, variants and states.

Responsive preview.

Natural-language refinement.

Code editing.

Component documentation.

Code export.

Bring Your Own AI Key.

Codo-managed AI.

Future design-system integration.

PART B — FINAL ARCHITECTURE DECISIONS

B1. Single repository

Marketing and application must exist within one GitHub repository and one Next.js application.

Do not create separate repositories, separate Next.js applications or separate deployments.

Use a shared backend, authentication system, design system and component library.

B2. Route structure

Use Next.js App Router.

Recommended routes:

/
├── features/
├── how-it-works/
├── pricing/
├── examples/
├── about/
├── contact/
├── privacy/
├── terms/
│
├── login/
├── signup/
├── forgot-password/
├── verify-email/
│
└── app/
├── dashboard
├── new
├── projects/
├── components/
├── providers/
├── settings/
├── billing/
└── workspaces/

Use route groups:

src/app/
(marketing)/
(auth)/
(application)/
api/

The marketing website must be accessible without authentication.

Protected application routes require authentication.

B3. Authentication and guest access

Use Supabase Auth.

Public access

Visitors can:

Browse marketing pages.

View pricing.

Explore component examples.

Interact with public demonstrations.

Explore documentation.

Optional guest experience

Allow limited anonymous generation only if server-side abuse controls, request limits and isolated preview infrastructure are implemented.

Guest users must not be able to:

Save persistent projects.

Store AI credentials.

Access account-specific usage.

Subscribe to paid plans without an account.

Make guest generation configurable.

Authenticated access

Login is required to:

Save projects.

Save components.

Access component history.

Connect BYOK providers.

Use account-based managed AI allowances.

Access billing.

Manage account settings.

Create team workspaces.

Preserve the intended destination when redirecting users to login.

Enforce authorization server-side.

B4. Design and engineering reference

Mandatory reference:

https://github.com/prabhu-cg/Doxa

Inspect the current versions of:

DESIGN.md

DESIGN.portable.md

PRODUCT.md

AGENTS.md

CLAUDE.md

README.md

docs/tech-stack.md

docs/architecture.md

docs/coding-conventions.md

docs/security-principles.md

docs/environment.md

docs/project-structure.md

Doxa is the authoritative design-system and engineering reference.

Do not simply copy an old summary or invent replacement values.

Inspect the actual repository before implementation.

Visual rules

Inherit Doxa's:

Butter and charcoal colour system.

Newsreader 500 display typography.

DM Sans interface typography.

Spacing tokens.

Border and radius tokens.

Button styles.

Input styles.

Menu and dialog styles.

Focus states.

Dark theme.

Responsive conventions.

Accessibility conventions.

Flat-at-rest surface philosophy.

Restrained elevation.

Motion rules.

Key documented visual characteristics include:

Accent: #E8B923

Accent hover: #D4A615

Accent text: #826400

Desk: #FCFAF3

Sand: #F8F4E4

Background: #FFFFFF

Main text: #353335

Body text: #4D4A4D

Muted text: #6B6B6B

Hairline: #ECE5CC

Control border: #8A7F6E

Follow the actual token definitions in Doxa if these values change.

Shape conventions:

Buttons: pill.

Inputs: 8px.

Menus: 12px.

Cards and panels: 20px.

Themes:

Light.

Warm charcoal dark.

Do not add an automatic system theme if Doxa does not support it.

Codo brand

Use the approved Codo geometric C / modular-block logo direction.

Use the tagline:

"Build components. Your way."

Create:

Primary logo.

Compact logo.

Monochrome logo.

Favicon.

App icon.

Social sharing image.

Do not invent another brand colour system.

Important design distinction

Codo must not copy Doxa's feedback-management layouts.

Create Codo's own product experience:

Component workbench.

Preview panel.

Properties inspector.

Code editor.

Technology configuration.

Project dashboard.

Retain Doxa's visual language while designing layouts specifically for component creation.

B5. Technology stack

Follow the current Doxa repository's exact dependency versions and engineering conventions.

Expected stack:

Next.js App Router.

React.

TypeScript.

Tailwind CSS.

shadcn/ui.

Supabase PostgreSQL.

Supabase Auth.

Prisma.

Zod.

React Hook Form.

Stripe.

Vitest.

Playwright.

pnpm.

Vercel.

Do not introduce a second database, ORM, authentication system or styling framework for Codo's own interface.

B6. Generated component technology choices

Codo's own interface uses Tailwind.

Generated output must be configurable independently.

Initial framework

React.

Do not claim support for Vue, Angular or Svelte until their adapters are implemented and tested.

Initial CSS frameworks

Tailwind CSS.

Bootstrap.

Initial component libraries

Material UI.

Chakra UI.

Explain the distinction:

A CSS framework controls styling, layout, spacing and responsiveness.

A component library provides ready-made interface building blocks, frequently with built-in behaviour.

Users must be able to select either category independently.

Language

TypeScript.

JavaScript.

Compatibility

Use a deterministic Technology Compatibility Registry.

Do not allow AI to determine authoritative technical compatibility.

Initial examples:

React + Tailwind: compatible.

React + Bootstrap: compatible.

React + Material UI: compatible.

React + Chakra UI: compatible.

React + Tailwind + Material UI: compatible with configuration and style ownership rules.

React + Bootstrap + Chakra UI: require explicit conflict checks.

Unsupported framework/library combinations: blocked.

Validate actual package versions, dependencies, peer requirements, configuration and CSS conflicts before enabling a combination.

PART C — AI ARCHITECTURE AND MONETISATION

C1. AI provider architecture

Create a provider-independent AI gateway.

Initial managed provider:

Groq.

BYOK architecture:

Groq first.

OpenAI adapter after validation.

Anthropic adapter after validation.

Additional providers through future adapters.

Do not expose untested provider/model combinations.

Use a common AI provider interface.

Keep provider-specific code outside the component-generation engine.

The generator must work with either managed AI or BYOK.

C2. BYOK

Users can connect their own supported AI provider API keys.

BYOK is available on Free and paid plans.

Users pay their provider directly.

BYOK requests do not consume Codo-managed AI credits.

BYOK still consumes Codo infrastructure and is subject to resource limits.

Credential security

Encrypt keys server-side.

Use authenticated encryption.

Keep encryption secrets outside the database.

Never expose keys to client JavaScript.

Never store plaintext keys.

Never include credentials in logs.

Mask credentials in the UI.

Support testing, replacement and disconnection.

Enforce strict account ownership.

Redact credentials from error monitoring and analytics.

Never send credentials to unrelated providers.

Never return decrypted credentials to the browser.

Use a server-only AI gateway.

Do not accept arbitrary user-supplied API endpoints in the first release.

C3. Subscription model

Initial plan hypotheses:

Plan

Price/month

Managed generations/month

Free

₹0

10

Starter

₹499

100

Pro

₹999

300

Studio

₹1,999

800

All prices and limits must be configurable.

Free

BYOK.

React generation.

Tailwind and Bootstrap.

Basic preview.

Basic export.

Limited saved projects.

10 managed AI generations.

Starter

BYOK.

100 managed AI generations.

More saved projects.

Variants and states.

Responsive preview.

Documentation.

Expanded export.

Pro

BYOK.

300 managed AI generations.

Advanced refinement.

Component library support.

Design token mapping.

Accessibility checks.

Advanced export.

Studio

BYOK.

800 managed AI generations.

Team workspaces.

Shared libraries.

Collaboration.

Advanced design-system workflows.

Custom adapter capabilities.

Do not include unlimited managed AI.

Entitlement rules

One central entitlement service.

Server-side feature enforcement.

Database-backed plan configuration.

Usage ledger.

Monthly allowance resets.

Idempotent accounting.

Concurrent request protection.

Failed-generation handling.

Graceful quota exhaustion.

Never rely on client-side checks alone.
