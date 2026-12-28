# Phase 3 — Component workbench and live preview

## Objective

Create Codo's central interactive editing experience.

## Implementation prompt

Build the Component Workbench. It must be a usable component development environment.

### 3.1 Workspace

Create: prompt and component information; technology summary; preview panel; properties inspector; variants and states; code editor; export controls.

Use a responsive, configurable panel layout. Do not overcrowd the interface.

### 3.2 Preview environment

Render components in an isolated sandboxed iframe. Support desktop, tablet, mobile, custom viewport, refresh, loading state and error reporting.

Do not execute arbitrary generated code in the main application origin. Use a controlled message protocol. Never expose authentication tokens, credentials or internal application secrets to the preview.

### 3.3 Properties

Automatically expose supported component properties. Allow users to edit text, labels, values, boolean properties, numeric properties, select properties, variants and states. Update the preview immediately.

### 3.4 Component states

Support applicable states: default, hover, focus, active, disabled, loading, error, success, empty, selected.

### 3.5 Code editor

Integrate Monaco Editor. Support TypeScript, JavaScript, syntax highlighting, editing, search, formatting, copy, save, reset to generated version, and maintain version history. Do not overwrite user-approved code silently.

### 3.6 Refinement

Allow natural-language refinements, for example: make this button more compact; add a loading state; improve keyboard accessibility; add a trailing icon; make the component responsive; add a secondary variant.

Update the universal specification before regenerating code. Preserve approved requirements.

### 3.7 History

Support autosave, version history, restore, duplicate and compare changes.

## Acceptance criteria

Preview works securely. Properties update correctly. Variants and states work. Responsive testing works. Code editing works. Refinement preserves requirements. Version history works.

Stop after Phase 3.
