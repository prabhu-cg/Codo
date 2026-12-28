# Phase plan (proposed, awaiting approval)

The brief asks for phase-gated delivery but does not list phases. A phase is done when lint, typecheck, tests and build pass, its exit check is met and the owner approves it.

| #   | Phase                                                                                    | Exit check                                                                                  |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 0   | Foundation: tooling, tokens, themes, brand assets, env and Prisma plumbing               | Home page renders in both themes                                                            |
| 1   | Auth and app shell: Supabase Auth, profiles, protected `/app`, redirect back after login | A user can sign up, verify, log in and reach only their own data                            |
| 2   | Marketing site: all public routes, pricing from plan data                                | Every route in the brief's marketing list is live                                           |
| 3   | Component specification and compatibility registry (no AI)                               | Allowed and blocked stack combinations are covered by tests                                 |
| 4   | AI gateway (Groq), entitlements, usage ledger, first generation                          | A prompt yields a valid specification and React code; quotas hold under concurrent requests |
| 5   | Isolated preview and workbench, projects and saved components                            | Generated code renders with no access to Codo's origin                                      |
| 6   | Properties, variants, states, responsive preview, refinement, code editor                | A component can be configured and refined without regenerating from scratch                 |
| 7   | Validation, accessibility checks, documentation, export                                  | An exported component builds in a clean project for each supported stack                    |
| 8   | BYOK: Groq, then OpenAI and Anthropic once validated                                     | Keys are encrypted and never reach the browser                                              |
| 9   | Billing with Stripe                                                                      | A test-mode subscription changes entitlements through webhooks                              |
| 10  | Workspaces, shared libraries, design-system import                                       | Members see only their workspace's components                                               |

Guest generation is optional and comes only after rate limiting and preview isolation exist.

## To settle before the phase that needs it

- **Phase 1:** a Supabase project and its credentials.
- **Phase 4:** a Groq API key, and the model to validate.
- **Phase 9:** prices are in INR; confirm that a Stripe account is available for the business's country (Stripe India onboarding has been by invitation).
