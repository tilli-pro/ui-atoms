# Code Connect templates

Parserless Code Connect templates (`*.figma.ts`) for the Figma file
"ui-atoms — Beacon design system". Each file maps one Figma component set to
its `@tilli.dev/ui-atoms` import, so Dev Mode and the Figma MCP
`get_design_context` return ui-atoms code instead of generated markup.

The folder sits outside `src/` so the package typecheck and build never see
the `figma` import, and outside `files` so the templates are not published to npm.

## Publishing

1. The Figma file must be in a team project and published as a library.
   Code Connect stores mappings in the library; unpublished components are refused.
2. `FIGMA_ACCESS_TOKEN` needs the Code Connect write scope and edit access to the library file.
3. From the repo root: `npx @figma/code-connect connect publish` (reads `figma.config.json`).

## Covered

Button, Badge, Input, Textarea, Select, Field, Card, Table cell, Empty, Alert,
Avatar, Spinner, Menu item, Dialog, Tooltip, Switch, Checkbox.

Avatar and Spinner have no `size` prop in code, so the Figma `Size` variant is
not emitted; size them with a class.
