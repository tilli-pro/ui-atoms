---
"@tilli.dev/ui-atoms": minor
---

The package now ships its reference as an agent skill in `skills/ui-atoms/`: a `SKILL.md` with the rules and the component index, one page per component (parts, props, variants, `data-slot` values and the stories as code), the tokens and the guidelines. It is generated from the source and stamped with the released version, so a coding agent in a project that installs the package can read the API of that exact version from disk. Run `npx @tanstack/intent@latest install`, or copy `node_modules/@tilli.dev/ui-atoms/skills/ui-atoms` into your agent's skills folder. It adds about 110 KB to the download and 0.5 MB on disk; nothing in `dist` changes.
