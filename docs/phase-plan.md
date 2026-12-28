# Phase plan

Phases 0 and 1 are specified by the owner in [`phases/`](phases/). Phases 2 onward are a proposal awaiting approval. Each phase stops at its gate for the owner's approval.

| #   | Phase                                                                                            | Exit check                                                                                  |
| --- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| 0   | [Foundation and design system](phases/phase-0.md)                                                | Acceptance criteria in the spec                                                             |
| 1   | [Marketing website, authentication and application shell](phases/phase-1.md), including projects | Acceptance criteria in the spec                                                             |
| 2   | Component specification and compatibility registry (no AI)                                       | Allowed and blocked stack combinations are covered by tests                                 |
| 3   | AI gateway (Groq), entitlements, usage ledger, first generation                                  | A prompt yields a valid specification and React code; quotas hold under concurrent requests |
| 4   | Isolated preview, workbench and saved components                                                 | Generated code renders with no access to Codo's origin                                      |
| 5   | Properties, variants, states, responsive preview, refinement, code editor                        | A component can be configured and refined without regenerating from scratch                 |
| 6   | Validation, accessibility checks, documentation, export                                          | An exported component builds in a clean project for each supported stack                    |
| 7   | BYOK: Groq, then OpenAI and Anthropic once validated                                             | Keys are encrypted and never reach the browser                                              |
| 8   | Billing with Stripe                                                                              | A test-mode subscription changes entitlements through webhooks                              |
| 9   | Workspaces, shared libraries, design-system import                                               | Members see only their workspace's components                                               |

Guest generation is optional and comes only after rate limiting and preview isolation exist.

## To settle before the phase that needs it

- **Phase 1:** a Supabase project and its credentials.
- **Phase 3:** a Groq API key, and the model to validate.
- **Phase 8:** prices are in INR; confirm that a Stripe account is available for the business's country (Stripe India onboarding has been by invitation).
