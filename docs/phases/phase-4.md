# Phase 4 — Technology compatibility and code export

## Objective

Support the selected technology combinations and deliver usable code packages.

## Implementation prompt

Implement the Technology Compatibility Registry and adapter architecture.

### 4.1 Configuration UI

Separate framework, CSS framework, component library and language. Explain each category to first-time users.

### 4.2 Initial supported configuration

Framework: React. CSS frameworks: Tailwind CSS, Bootstrap. Component libraries: Material UI, Chakra UI. Languages: TypeScript, JavaScript.

### 4.3 Compatibility registry

Store framework and version; CSS framework and version; component library and version; language; peer dependencies; package dependencies; required configuration; styling ownership; CSS conflicts; supported capabilities; adapter version; validation status.

Statuses: Compatible; Compatible with configuration; Incompatible.

### 4.4 Dynamic compatibility

When users select a framework or library: filter incompatible options; explain unavailable combinations; suggest compatible alternatives; revalidate after every change; block invalid generation. Do not silently disable controls. Do not use AI to determine compatibility.

### 4.5 Styling ownership

Handle overlapping styling systems carefully. For example, React + Tailwind + Material UI may be allowed with explicit rules defining which system owns layout, component styling, tokens and CSS precedence. Do not blindly layer CSS frameworks and component library styles.

### 4.6 Adapter architecture

Separate adapters for framework, CSS framework, component library, language and export. Prepare extension points for future Vue, Angular, Svelte and Vanilla HTML/CSS/JS adapters. Do not claim they are supported until implemented and tested.

### 4.7 Custom integration readiness

Prepare future custom integrations for CSS frameworks, component libraries and design systems. Integration maturity: Verified, Partial, Unverified. Do not execute arbitrary package installation or untrusted remote configuration.

### 4.8 Export

Support individual component download, complete component package, ZIP export, source code, styles, type definitions, dependencies, README, usage examples and documentation.

### 4.9 Quality validation

Implement syntax validation, TypeScript validation, dependency checks, missing import detection, accessibility checks, responsive checks where practical and build validation. Only label output production-ready after applicable checks pass.

## Acceptance criteria

Compatibility registry works. Incompatible combinations are blocked. Feedback explains restrictions. All supported initial combinations are tested. ZIP export works. Downloaded package has valid structure.

Stop after Phase 4.
