PHASE 1 — MARKETING WEBSITE, AUTHENTICATION AND APPLICATION SHELL

Objective

Build the public marketing website and authenticated application foundation together in the same Next.js project.

Implementation prompt

Implement the complete public website, authentication and initial application shell.

Do not create separate applications or deployments.

1.1 Marketing website

Create:

Homepage.

Features.

How it works.

Pricing.

Examples.

About.

Contact.

Privacy.

Terms.

Homepage

Hero:

"Build components. Your way."

Supporting copy:

"Turn prompts into reusable UI components. Choose your technology stack, customise every detail and export code that's ready to work in your project."

Primary CTA:

"Start building free"

Secondary CTA:

"Explore components"

Explain:

Prompt-to-component generation.

Technology selection.

Interactive preview.

Component properties.

Code export.

BYOK.

Managed AI.

Marketing page sections

Hero with realistic workbench visual.

Problem and solution.

How Codo works.

Technology choices.

Reusable components.

BYOK and managed AI.

Component gallery.

Target audiences.

Pricing preview.

FAQ.

Final CTA.

Footer.

Marketing visual rules

Follow Doxa's marketing conventions.

Use:

Desk and white alternating sections.

Restrained hero typography.

One accent voice.

Newsreader headings.

DM Sans body.

Minimal elevation.

Hairline dividers.

Responsive product visuals.

Do not use generic AI landing-page templates, fake testimonials, invented customer logos or fabricated performance statistics.

Create real product visuals where the application components exist.

If a feature is not yet implemented, use clearly labelled demonstration content. Do not claim it is live.

Features page

Explain:

Prompt generation.

Universal component specification.

Framework selection.

CSS framework selection.

Component library selection.

Compatibility checks.

Live preview.

Variants and states.

Refinement.

Export.

BYOK.

Managed AI.

Future design-system integration.

How it works

Show:

Prompt
→ Requirement interpretation
→ Universal specification
→ Compatibility validation
→ Technology adapter
→ Code generation
→ Validation
→ Preview
→ Export.

Pricing page

Display the Free, Starter, Pro and Studio plans.

Use central plan configuration.

Explain managed AI allowances and BYOK separately.

Do not advertise unavailable features.

Component examples

Create a gallery of real examples:

Buttons.

Cards.

Pricing cards.

Navigation.

Forms.

Tables.

Tabs.

Dialogs.

Alerts.

Filters.

Search.

Dashboards.

Support search and category filters.

Provide a "Build something like this" action.

SEO

Implement:

Metadata.

Canonical URLs.

Open Graph.

Sitemap.

Robots.

Semantic markup.

Structured data where appropriate.

Optimised images.

Internal linking.

1.2 Authentication

Use Supabase Auth.

Implement:

Signup.

Login.

Email verification.

Password reset.

Logout.

Session management.

Google OAuth, once configured and tested.

Authentication must not be required to browse marketing pages or examples.

1.3 Guest access

Public demonstrations should work without registration.

Optionally allow limited guest generation when secure rate limiting and isolated execution are implemented.

Do not allow guest API-key storage or persistent projects.

1.4 Onboarding

After signup, offer lightweight onboarding.

Collect:

Display name.

Primary use: Design / Development / Both.

Experience: Beginner / Intermediate / Advanced.

Preferred AI mode.

Allow users to skip optional questions.

Do not force API-key configuration during signup.

1.5 Application shell

Create:

Dashboard.

Application sidebar.

Header.

User menu.

Theme toggle.

New component action.

Recent projects.

Usage summary.

Plan information.

Provider connection status.

1.6 Projects

Implement:

Create.

Rename.

Duplicate.

Archive.

Delete.

Search.

Sort.

Open.

Enforce ownership on the server.

Acceptance criteria

Marketing routes are public.

Authentication works.

Protected application routes require login.

Guest restrictions work.

Project CRUD works.

Marketing and app use the same design system.

Every CTA has a real destination.

Responsive layouts work.

SEO and accessibility checks pass.

Stop after Phase 1.
