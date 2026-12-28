# Code Connect templates

Parserless Code Connect templates (`*.figma.ts`) for the Figma file
"ui-atoms — Beacon design system". Each file maps one Figma component set to
its `@tilli.dev/ui-atoms/<component>` import (the package has no root entry),
so Dev Mode and the Figma MCP `get_design_context` return ui-atoms code instead
of generated markup.

The folder sits outside `src/` so the package typecheck and build never see
the `figma` import, and outside `files` so the templates are not published to npm.

## Publishing

1. The Figma file must be in a team project and published as a library.
   Code Connect stores mappings in the library; unpublished components are refused.
2. `FIGMA_ACCESS_TOKEN` needs the Code Connect write scope and edit access to the library file.
3. From the repo root: `npx @figma/code-connect connect publish` (reads `figma.config.json`).

## Covered

Button, Badge, Input, Textarea, Select, Field, Card, Table cell, Empty, Alert,
Avatar, Spinner, Menu item, Dialog, Tooltip, Switch, Checkbox, plus the shells
(`*-shell.figma.ts`): Card, Frame, Frame panel, Dialog, Alert dialog, Sheet,
Popover, Menu, Select and Combobox popups, and Composer. A shell is the part's
own chrome with a `Content` slot; screens use shells for composite parts, so a
pulled-back screen reads as `<Card>…</Card>` rather than markup.

## Drift check

`snapshot.json` is an export of the Figma file's colour and radius variables, its
component variant options and its component pages. `pnpm figma:drift` compares it
with `design-system/tokens.json` and the component pages (tokens in all four
modes, radius steps, coverage, variant options). Refresh the snapshot each time
the Figma file is synced to a release; the Variables REST API that would let CI
read Figma directly needs an Enterprise plan.

Avatar and Spinner have no `size` prop in code, so the Figma `Size` variant is
not emitted; size them with a class.
