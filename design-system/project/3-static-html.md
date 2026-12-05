# Static HTML (no React)

Each theme compiles to one standalone stylesheet with every class the components and their stories use: `css/tilli.css`, `css/neutral.css`, `css/nudge.css`, `css/beacon.css` in the repository's `design-system/` folder (served at https://tilli-pro.github.io/ui-atoms/design-system/css/tilli.css). Link one; switch mode and contrast with `data-theme` and `data-contrast` on `<html>`.

Every component's reference page carries the markup its stories render, with the classes and `data-slot` attributes the React component writes. Components marked **complete** (Badge, Card, Button and other presentational parts) need nothing else. Components marked **look-only** show their rendered state; opening, selecting and keyboard behaviour need the React route.

Only classes that appear in the components or the stories are compiled. For your own layout, use those (flex, gap, padding steps the stories use) or plain CSS on the tokens (`var(--background)`, `var(--border)`).
