# Codo design

Doxa (https://github.com/prabhu-cg/Doxa, read at commit `5bec953`) is the authoritative visual reference. `docs/doxa-design.portable.md` is a copy of its portable spec. Token values live in `src/app/globals.css`, copied from Doxa; where prose and tokens disagree, the tokens win.

## Inherited rules

- One amber accent (`#e8b923`) used as a fill, never as small text. Accent-coloured text is ochre `#826400`.
- Newsreader 500 for headings, DM Sans for everything else.
- Pill buttons, 8px inputs, 12px menus, 20px cards and panels.
- Flat at rest: depth is ground plus a 1px hairline; shadows only for overlays.
- Light (default) and warm charcoal dark. No system option.
- Motion answers an action, then stops; respect reduced motion.
- Token classes only: no hard-coded hex or `bg-white` in components.

## Codo's own surfaces

Codo does not reuse Doxa's feedback layouts. The component workbench (preview, properties inspector, code editor, technology configuration) and the project dashboard are designed in their own phases. Generated components are previewed in isolation and never inherit Codo's theme.

## Brand

The mark is a geometric C made of two modular halves with a third block in its mouth (draft, awaiting approval).

| Asset                           | File                                                        |
| ------------------------------- | ----------------------------------------------------------- |
| Primary logo (light, dark)      | `public/brand/codo-logo.svg`, `codo-logo-dark.svg`          |
| Compact                         | `public/brand/codo-mark.svg`                                |
| Monochrome                      | `public/brand/codo-logo-mono.svg`, `codo-mark-mono.svg`     |
| Favicon, app icon, social image | `src/app/icon.svg`, `apple-icon.png`, `opengraph-image.png` |

In the app use `CodoLogo` and `CodoMark` from `src/components/brand/`.
