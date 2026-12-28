# Phase plan

Phases 0 to 5 are specified by the owner in [`phases/`](phases/). Phases 6 onward are a proposal awaiting approval. Each phase stops at its gate for the owner's approval.

| #   | Phase                                                                                            | Exit check                                                     |
| --- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| 0   | [Foundation and design system](phases/phase-0.md)                                                | Acceptance criteria in the spec                                |
| 1   | [Marketing website, authentication and application shell](phases/phase-1.md), including projects | Acceptance criteria in the spec                                |
| 2   | [Universal component generation engine](phases/phase-2.md): React, Tailwind CSS, Groq            | Acceptance criteria in the spec                                |
| 3   | [Component workbench and live preview](phases/phase-3.md)                                        | Acceptance criteria in the spec                                |
| 4   | [Technology compatibility and code export](phases/phase-4.md)                                    | Acceptance criteria in the spec                                |
| 5   | [BYOK and managed AI provider gateway](phases/phase-5.md)                                        | Acceptance criteria in the spec                                |
| 6   | Entitlement service and database-backed plans                                                    | Paid-plan quotas hold                                          |
| 7   | Billing with Stripe                                                                              | A test-mode subscription changes entitlements through webhooks |
| 8   | Workspaces, shared libraries, design-system import                                               | Members see only their workspace's components                  |

Guest generation is optional and comes only after rate limiting exists.

## To settle before the phase that needs it

- **Phase 1:** a Supabase project and its credentials.
- **Phase 2:** a Groq API key for live verification.
- **Phase 7:** prices are shown in INR (India) and GBP (elsewhere); confirm that a Stripe account is available for the business's country (Stripe India onboarding has been by invitation).
