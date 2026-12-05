---
name: design-system
description: Use when building UI with @tilli.dev/ui-atoms or the tilli, neutral, nudge or beacon themes (an app screen, a static HTML mock, a single-page React prototype, a claude.ai artifact), when choosing a component, its parts, props or variants, a colour or radius token, or when design-system/ must be regenerated or `pnpm design-system --check` fails.
---

# The ui-atoms design system

`design-system/` at the repository root is the generated reference for the package and its
themes. It is the source of truth for what exists; read it before writing UI, and never
invent a part, prop, variant or token it does not list.

## Using it

1. Read `design-system/README.md`: how to use it, the two consumption modes, copy-paste
   starting points. Outside the repository the same files are at
   https://tilli-pro.github.io/ui-atoms/design-system/ (start at `llms.txt` there).
2. Default to the **tilli** theme; neutral, nudge and beacon only when asked.
3. Rules (brand colour, spectrum, high contrast, accessibility) are in
   `design-system/guidelines.md`; values per theme, mode and contrast in
   `design-system/tokens.md`. `README.md` lists what the source does not say: do not fill
   those gaps with invented rules.
4. Before using a component, read `design-system/components/<name>.md`: parts, the props
   the package adds over Base UI, variants and sizes, `data-slot` values, the stories as
   code and as static markup.
5. Pick the mode:
   - **In an app**: import from `@tilli.dev/ui-atoms/<name>` and the theme stylesheet, as
     the component page shows.
   - **Static HTML**: link `design-system/css/<theme>.css` and copy markup from the
     component page or `design-system/recipes/<name>.html`. Components marked look-only do
     not open, select or respond to the keyboard without React.
   - **React in one page**: `design-system/project/components/lib/react.js`,
     `react-dom.js`, then `bundle.js` (`window.UiAtoms`, Base UI as `window.UiAtoms.BaseUI`)
     with `bundle.css`.

## Changing it

Never edit `design-system/` by hand. After changing a component, story, theme or doc:
`pnpm build`, then `pnpm design-system`, and commit the result with the change. The same run
writes `packages/ui-atoms/skills/`, the skill published inside the npm package for agents in
consuming apps: never edit that by hand either. CI runs `pnpm design-system --check`. The generator is `scripts/design-system/`; its tests are
`__tests__/design-system/`.
