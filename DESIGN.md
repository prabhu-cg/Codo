# Codo design

Doxa (https://github.com/prabhu-cg/Doxa, read at commit `5bec953`) is the authoritative reference; `docs/doxa-design.portable.md` is a copy of its portable spec. Token **values** are defined once, in `src/app/globals.css`. This file records what each token is for.

## Inherited tokens

| Token                                                         | Role                                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------------- |
| `background`, `card`, `popover`                               | Paper: what people work with                                          |
| `surface`, `sidebar`                                          | Desk: chrome, marketing bands                                         |
| `secondary`, `muted`                                          | Sand: hover, secondary tint, skeletons                                |
| `foreground`, `ink`, `muted-foreground`                       | Headings, body, meta                                                  |
| `primary`, `primary-hover`                                    | Butter amber fill and its hover                                       |
| `primary-foreground`                                          | Charcoal on amber                                                     |
| `primary-text`, `ring`                                        | Ochre: the only accent used as text, and focus                        |
| `primary-soft`, `accent`                                      | Selected tab, row, nav item                                           |
| `border`, `border-strong`                                     | Hairlines; outline buttons and menus                                  |
| `input`                                                       | Field outlines                                                        |
| `success`, `warning`, `info`, `destructive` (+ `-soft`)       | Semantic states                                                       |
| `rounded-full` / `rounded-lg` / `rounded-xl` / `rounded-card` | Buttons / inputs (8px) / menus (about 12px) / cards and panels (20px) |
| `font-display` / `font-sans` / `font-mono`                    | Newsreader 500 / DM Sans / Geist Mono                                 |
| `shadow-drawer`, `shadow-raised`                              | Overlays only                                                         |

## Rules

- Amber is a fill, never small text. One accent, no gradients or glows.
- Flat at rest: depth is ground plus a 1px hairline.
- Light (default) and warm charcoal dark. No system option.
- One filled primary button per view. Destructive is outline with red text.
- Create, edit and settings open in a right-hand `Drawer`; only destructive confirmations use a dialog.
- Motion answers an action, then stops; respect reduced motion.
- Token classes only: no hex or `bg-white` in components.

## Components

Primitives are in `src/components/ui/`; shared pieces (`Drawer`, `FormField`, `EmptyState`, `LoadingState`, `ThemeMenu`, `PageContainer`, `PageHeader`) in `src/components/`. Review them all at `/design-system` (hidden in production).

## Workbench components

Built in `src/features/workbench/`.

| Component                | Behaviour                                                                                                                                                                                                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workbench                | One canvas (a toolbar, then preview and/or code) beside one tabbed panel: Properties, Refine, History, Export. Checks and About sit under the canvas. Narrow, it stacks, canvas first.                                                                                                                   |
| Preview panel            | Sandboxed frame on a desk ground, with viewport and state toggles and a size and zoom bar joined to it. Full width is as wide as the space and as tall as the component. Zoom only magnifies, so the size shown never changes with it; set viewports also fit. It never inherits Codo's tokens or theme. |
| Properties inspector     | Labelled fields for properties, variants and starting state; 12px/600 group labels, sentence case.                                                                                                                                                                                                       |
| Code editor              | Monaco with Geist Mono; follows the Codo theme. Comparison replaces it until closed.                                                                                                                                                                                                                     |
| Technology configuration | One segmented row per choice, describing only the chosen option. Nothing is disabled: a clashing option carries a warning icon and a line saying why; choosing it offers alternatives and blocks only Generate.                                                                                          |

## Marketing and sign-in layout

- **Bands:** `Section tone` is paper, desk, `ink` or `amber`. Charcoal and amber bands keep their colour in light and dark and re-point the tokens inside them. At most one amber band a page.
- **Headings:** no eyebrow labels. A titled `Section` holds its heading in a left column from `lg`; other pages open with `PageIntro`.
- **Bench:** the home page runs components Codo really generated (`src/features/showcase`), shown with their exact source and prompt. Never substitute hand-written ones.
- **Sign-in:** from `lg`, photograph left (58%) under a flat charcoal scrim, form right on desk. Credit in `public/auth/CREDITS.md`.

## Brand

The mark is the owner's artwork: an amber cube (`#D4A615`) between two braces (`public/brand/codo-mark.svg`). Braces are black on light grounds and follow the text colour on dark.

| Asset                           | File                                                        |
| ------------------------------- | ----------------------------------------------------------- |
| Primary logo (light, dark)      | `public/brand/codo-logo.svg`, `codo-logo-dark.svg`          |
| Compact                         | `public/brand/codo-mark.svg`                                |
| Monochrome                      | `public/brand/codo-logo-mono.svg`, `codo-mark-mono.svg`     |
| Favicon, app icon, social image | `src/app/icon.svg`, `apple-icon.png`, `opengraph-image.png` |

In the app use `CodoLogo` and `CodoMark` from `src/components/branding/`.
