PHASE 2 — UNIVERSAL COMPONENT GENERATION ENGINE

Objective

Build the central prompt-to-component engine.

Implementation prompt

Implement a provider-independent generation engine.

Do not build a simple prompt-to-code chatbot.

2.1 Generation workflow

Implement:

Prompt
→ Requirement interpretation
→ Universal component specification
→ Validation
→ Technology adapter
→ Code generation
→ Build validation.

2.2 Prompt interface

Provide:

Prompt textarea.

Example prompts.

Generate button.

Technology selection summary.

Advanced settings.

Generation progress.

Error feedback.

Example:

"Create a responsive pricing card with three tiers, a highlighted recommended plan, monthly and annual billing and accessible interactions."

2.3 Universal component specification

Create a versioned Zod schema.

Support:

Name.

Purpose.

Description.

Semantic structure.

Elements.

Properties.

Default values.

Variants.

States.

Interactions.

Responsive behaviour.

Accessibility.

Keyboard behaviour.

Content.

Styling intent.

Design tokens.

Dependencies.

Validation requirements.

Generate a strict typed schema rather than accepting arbitrary unvalidated JSON.

2.4 Generation engine

Implement:

Prompt parser.

Requirement normaliser.

Specification generator.

Specification validator.

Generation orchestrator.

Framework adapter interface.

CSS adapter interface.

Component library adapter interface.

2.5 AI integration

Implement a common AI provider interface.

Implement Groq first.

Do not couple the component generator to Groq-specific response formats.

2.6 React adapter

Generate React components in:

TypeScript.

JavaScript.

Support:

Semantic HTML.

Reusable props.

Functional interactions.

Accessible controls.

Responsive styling.

Required imports.

Dependency metadata.

Do not generate an entire application when the user asks for one component.

2.7 Deterministic processing

Use application logic for:

Schema validation.

Naming.

Dependency resolution.

Compatibility.

Required configuration.

Formatting.

Packaging.

AI must not determine authoritative technical compatibility.

2.8 Error recovery

Handle:

Invalid prompts.

Incomplete output.

Invalid schema.

Unsupported features.

Provider errors.

Rate limits.

Timeouts.

Build errors.

Acceptance criteria

Prompts produce validated specifications.

React TypeScript generation works.

React JavaScript generation works.

Generated code includes metadata and dependencies.

Invalid results are rejected.

Tests cover generation and validation.

Stop after Phase 2.
