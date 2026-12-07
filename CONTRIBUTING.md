# Contributing

## Licensing tripwire (read before copying any code in)

`@tilli.dev/ui-atoms` is MIT. Components originate from the **coss ui registry**
(`apps/ui/` of github.com/cosscom/ui, formerly github.com/cosscom/coss — MIT per that repo's
README/LICENSING.md at the pinned revision; `main` has since moved the components to
`packages/ui/src/components/` under a root MIT license).
The coss monorepo root is **AGPL-3.0**; only `apps/ui/` (the registry) and `apps/origin/`
are MIT. NOTHING from any other monorepo path may be copied into this repository, and
`apps/origin/` is not used here either.

Rules:
1. Only copy from `apps/ui/registry/**` (the registry) or from the coss registry JSON
   (`https://coss.com/ui/r/{name}.json`). The one other permitted source is the shadcn/ui
   registry (`https://ui.shadcn.com/r/styles/base-nova/{name}.json`, MIT), for components
   that were never coss components — pinned under `.shadcn-base/`, see below. Record the
   source path in the PR body.
2. Preserve upstream notices: additions to THIRD-PARTY-NOTICES.md ship in the same PR.
3. No customer content, tenant tokens, fonts, internal hostnames or env files: the CI content
   scan (`pnpm content-scan`) fails the PR. Do not add exclusions to pass it. The only standing
   exclusions are the scanner and its own test, the lockfile, THIRD-PARTY-NOTICES.md, and a
   `scripts/private/` term file with its tests where a checkout keeps one
   (`pnpm content-scan --terms <file>` supplies terms from anywhere else). The permanent coss
   tooling in `scripts/coss/` is **not** excluded and must stay clean.
4. Optional peers stay optional: a new third-party runtime dependency needs a subpath
   and a `peerDependenciesMeta` entry, never an unconditional `dependencies` entry.
5. Every component change carries a changeset.

## The coss base (`scripts/coss/`, `.coss-base/`)

`scripts/coss/` is permanent tooling and outlives the port: `manifest.ts` pins the coss
revision and the per-component dispositions, `coss-lock.json` records a SHA-256 per
fetched file, and `.coss-base/` holds those exact bytes as provenance.

    pnpm fetch-coss --check --offline   the committed .coss-base/ bytes vs. the lock.
                                        No network; runs in the required CI job.
    pnpm fetch-coss --check             also asks the live registry. Fails whenever coss
                                        moves, so it runs on a schedule
                                        (.github/workflows/coss-drift.yml), never as a
                                        merge gate.
    pnpm fetch-coss --update            re-pin, in its own commit.

Refreshing: run `--update`, read `git diff .coss-base/`, re-apply our divergences where
the diff touches them, and commit the lock, `.coss-base/` and the component edits
together. Never hand-edit `.coss-base/` — the offline check exists to catch exactly that.

An item the registry adds after the pin (`postPin` in `manifest.ts`; none today) cannot be
verified against the pinned commit, so its digest is the pin and the lock records
`provenance` (source path, last commit) for it until the next refresh moves the pin past
it — as happened to `composer` and the `chat` kit in 2026-11. The coss repository is
`github.com/cosscom/ui` (renamed from `cosscom/coss` with history intact); `main` authors
the sources under `packages/ui/src/` and commits the registry build, byte-identical to what
the endpoint serves, under `apps/ui/registry/`. To find the revision to pin, take the head
of `main` and let `--update` prove it. When the pin moves, re-vendor `.agents/skills/coss/`
from `apps/ui/skills/coss/` at the same commit and update THIRD-PARTY-NOTICES.

## The shadcn base (`scripts/shadcn/`, `.shadcn-base/`)

Components with no coss counterpart (today `carousel`, `keep-ours`, and `resizable`, ported from its
base with our handle kept; the sidebar lived here for a day in 2026-11 before coss's
own was chosen) can be sourced from the shadcn/ui registry, style `base-nova`,
and pinned the same way: `scripts/shadcn/manifest.ts` lists
them, `shadcn-lock.json` records a SHA-256 per served file, and `.shadcn-base/` holds those
exact bytes. In the coss manifest they carry `source: "shadcn"` and no coss `registry`, so
`fetch-coss` never writes a `.coss-base/` file for them.

    pnpm fetch-shadcn --check --offline   the committed .shadcn-base/ bytes vs. the lock.
                                          No network; runs in the required CI job.
    pnpm fetch-shadcn --check             also asks the live registry; scheduled, never a
                                          merge gate (coss-drift.yml).
    pnpm fetch-shadcn --update            re-pin, in its own commit.

One difference from coss: shadcn serves *generated* files (a style is built from a
`cn-*`-placeholder template plus the style's tokens), so no commit of shadcn-ui/ui holds
the served bytes and the lock cannot verify them against the repository. The digest of the
served bytes is the pin; the template's last commit is recorded as provenance only.

## Base divergence records (`scripts/base-diff/`)

A raw `diff .coss-base/x.tsx src/components/x/index.tsx` is mostly house convention, so
real divergence hides in it. `base-diff` takes the conventions out and records what is
left, per locked upstream file, in `scripts/base-diff/divergences/<source>/<lock key>.json`
(`index.json` there is the one-line-per-record overview, plus the components with no base
and the `src/` files that are not compared, each with its reason).

    pnpm base-diff                  ranked summary of every record
    pnpm base-diff <name>…          a component (`badge`), a kit (`chat`), one kit file
                                    (`chat/chat-bubble`) or a vendored lib/hook
                                    (`hooks/use-media-query`): the text diff of the
                                    normalised base against ours, then the structural
                                    comparison
    pnpm base-diff --write          regenerate every record
    pnpm base-diff --check          recompute offline and fail, naming each stale, missing
                                    or orphaned record. Runs in the required CI job.

What it does, in two halves:

- **Text.** The base is normalised toward house shape by an AST codemod (`@babel/parser`;
  TypeScript 7 has no JS compiler API to parse with): comments dropped, registry imports
  rewritten to our relative `.js` paths, `class-variance-authority` → `cva` object syntax,
  `import type React` → the namespace form, the `"use client"` directive set from
  `use-client.json`, upstream's `isolatedDeclarations` annotations
  (`: React.ReactElement`, `export const X: typeof …`) dropped and value exports hoisted
  into one trailing `export { … }` block — those last two only where our file follows
  that convention (the chat kit, composer and the vendored libs keep upstream's) — and
  import aliases renamed to ours (`XPrimitive` → `BaseUIX`). JSX attributes are sorted in
  Biome's order before Biome sees them: its 2.5 sort assist corrupts an element whose
  attribute value holds another unsorted element (a guard fails the run if an attribute
  ever comes out duplicated). Biome then applies the
  lint fixes our tree is clean on (`noImplicitBoolean`, `useSimplifiedLogicExpression`,
  and the Tailwind class rules: Tailwind 4 names for legacy utilities, the variable
  shorthand, and the shared class order) and formats and organises imports with the repository's configuration; our file goes
  through the same formatting. The record keeps the added/removed line counts and a
  digest of the changed lines, so drift outside class strings is caught too.
- **Structure.** Both sides are read for their exports (values and types) and for the
  class tokens on each `data-slot` — from `cn(…)`, `cva` base/variants/compound
  variants in either syntax, plain `className` strings, interpolated constants and
  record lookups, following a styled part's classes through its `<Part>Primitive`
  (including `inputClassName`-style props) to the slot they land on. The base is read
  with its classes spelled the Tailwind 4 way first (`break-words` → `wrap-break-word`),
  as the linter keeps ours, so a renamed utility is not a divergence. Tokens are compared
  as sets per slot, and per variant where both sides derive the same condition; a class
  set that only moved to another element is reported as moved. A value imported from
  another module is one reference token (`{components/button#buttonVariants()}`), so a
  shared module's divergence is counted once, in its own record.

The size-ramp hold-back is classified, not hidden: for the files
`packages/ui-atoms/__tests__/size-ramp-holdback.test.ts` lists (read from that test), the
base is also compared with every `X … sm:Y` pair collapsed, and what that explains is
reported as `explained` apart from the `unexplained` remainder. Per-file deliberate
changes (header comments, `LIVE_IDS`) are not encoded as rules; the committed record is
where each one is acknowledged.

Not compared, and listed as such in `index.json`: components with no base (`tilli-only`),
our barrels (`chat/index.tsx`, `hooks/index.ts`), `utils.ts` (coss's `lib/utils` is not a
locked file), the theme modules and the CSS (coss keeps its styles outside the registry).

Refreshing: after `pnpm fetch-coss --update` (or `fetch-shadcn --update`), run
`pnpm base-diff --write` and review `git diff scripts/base-diff/divergences/` alongside
`git diff .coss-base/`: a record that changed because upstream moved is a place where a
re-port may be due. Any change to a component file also changes its record; regenerate
and commit the record with it. An `unexplained` token in a reviewed record should be
either the point of the pull request or a change the file's header comment or a
`LIVE_IDS` entry accounts for. A Biome upgrade can move the text digests; regenerate in
that commit.

## The design system (`scripts/design-system/`, `design-system/`)

`design-system/` is generated, never edited by hand: tokens from the theme stylesheets,
one reference page per component from its source and emitted types, examples and static
markup from the Storybook stories, the standalone stylesheets, and `design-system/project/`
(the claude.ai Design System artifact, with the IIFE bundle). After changing a component,
a story, a theme or the docs, run `pnpm build` then `pnpm design-system`, and commit the
result with the change. CI runs `pnpm design-system --check`, which fails when the committed
copy is stale. The same run writes `packages/ui-atoms/skills/ui-atoms/`, the agent skill
published inside the npm package (`scripts/design-system/skill.ts`): the component pages
without their static markup, the tokens and the guidelines, under a `SKILL.md`. It is
generated and checked with the rest, and `version-packages` stamps it with the released
version. `context7.json` at the root points Context7 at that folder and the themes README, so
its index is the same generated reference; its `rules` repeat the skill's and are kept by hand.
Pages serves `design-system/` at `/design-system/`; `llms.txt` is the entry point for
agents. The committed copy carries no font files (the content scan forbids them in the repository) and loads the faces from Google Fonts. To publish the artifact, run `pnpm design-system --publish <a directory outside the repository>`, which writes the same `project/` tree with the Sora, DM Sans and DM Mono files added, and upload that.

## Setup

Prerequisites: Node 24.22.2 and pnpm 10.19.0 (`packageManager`). The Node version is pinned in
`.tool-versions`: run `mise install` in the repository after you
[set up mise](https://mise.jdx.dev/getting-started.html). CI reads the same file, so local and
CI runs use one Node version. Then `pnpm install`.

## Workflow

Branch from `main`, conventional commits (`feat(button): …`), `pnpm lint:fix` before
committing, PR with CI green. `pnpm install` installs the lefthook git hooks
(`lefthook.yml`): commit-msg runs commitlint, pre-commit formats staged files with Biome,
pre-push runs typecheck and tests for what the branch changes relative to `origin/main`
(`scripts/pre-push.sh`; CI runs everything). Unit tests live in the `__tests__/` folder at the root
of the package they cover, mirroring its `src/` tree — never next to the source file.
Visual changes include the updated Linux baselines from CI (see
apps/storybook/visual/README.md).

On a pull request, CI's `storybook` and `visual` jobs and the packaging steps of `verify`
run only when the change can affect them; `scripts/ci-changes.ts` decides from the changed
paths, and the rest of `verify` always runs. A skipped job counts as passed. The push to
`main` after a merge runs everything, so add a path to that script when a new kind of file
starts to matter to a job.
