# Phase plan

Phases 0 to 4 are specified by the owner in [`phases/`](phases/). Phases 5 onward are a proposal awaiting approval. Each phase stops at its gate for the owner's approval.

| #   | Phase                                                                                            | Exit check                                                     |
| --- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| 0   | [Foundation and design system](phases/phase-0.md)                                                | Acceptance criteria in the spec                                |
| 1   | [Marketing website, authentication and application shell](phases/phase-1.md), including projects | Acceptance criteria in the spec                                |
| 2   | [Universal component generation engine](phases/phase-2.md): React, Tailwind CSS, Groq            | Acceptance criteria in the spec                                |
| 3   | [Component workbench and live preview](phases/phase-3.md)                                        | Acceptance criteria in the spec                                |
| 4   | [Technology compatibility and code export](phases/phase-4.md)                                    | Acceptance criteria in the spec                                |
| 5   | Entitlement service, database-backed plans and usage ledger                                      | Paid-plan quotas hold                                          |
| 6   | BYOK: Groq, then OpenAI and Anthropic once validated                                             | Keys are encrypted and never reach the browser                 |
| 7   | Billing with Stripe                                                                              | A test-mode subscription changes entitlements through webhooks |
| 8   | Workspaces, shared libraries, design-system import                                               | Members see only their workspace's components                  |

Guest generation is optional and comes only after rate limiting exists.

## To settle before the phase that needs it

- **Phase 1:** a Supabase project and its credentials.
- **Phase 2:** a Groq API key for live verification.
- **Phase 7:** prices are shown in INR (India) and GBP (elsewhere); confirm that a Stripe account is available for the business's country (Stripe India onboarding has been by invitation).
