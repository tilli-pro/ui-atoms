/** The entry README of `design-system/` and the plain-text index for agents (`llms.txt`). */

import { esmImportMap } from "./artifact.js";
import { GENERATED_NOTE, NAMESPACE, PUBLIC_BASE, REPO_URL } from "./paths.js";
import { type Facts, MD_HEADER } from "./reference.js";
import { code, fence, publicUrl, summary } from "./text.js";
import { THEMES } from "./tokens.js";
import type { Model } from "./model.js";

export function entryReadme(
  model: Model,
  facts: Facts,
  files: string[],
): string {
  const button = model.components
    .find((c) => c.dir === "button")
    ?.renders.find((r) => r.name === "Default");
  const out: string[] = [MD_HEADER, "# tilli ui-atoms design system", ""];
  out.push(
    `The design system of [\`@tilli.dev/ui-atoms\`](${REPO_URL}) ${model.version} and \`@tilli.dev/themes\` ${model.themesVersion}, generated from this repository's source by \`pnpm design-system\`: tokens from the theme stylesheets, components from their source and emitted types, examples from the Storybook stories. Public copy: ${PUBLIC_BASE} (plain-text index: [llms.txt](llms.txt)).`,
    "",
    "## How Claude should use it",
    "",
    "1. Default to the **tilli** theme. Use neutral, nudge or beacon only when asked (beacon is for applications with sections to tell apart; nudge is the Nudge product's palette).",
    "2. Read [guidelines.md](guidelines.md) for the rules the repository documents (brand colour, spectrum, theming, high contrast) and [tokens.md](tokens.md) for values.",
    "3. Before using a component, read its page in [components/](components/): its parts, the props it adds, its variants and the markup its stories render. Use only those parts, props and variants.",
    "4. Pick a consumption mode:",
    "   - **Static HTML** (no React): link one stylesheet and copy the markup. Components marked complete work as is; look-only ones show a state but do not open, select or respond to the keyboard.",
    "   - **React in one page**: load the React 19 runtime and the IIFE bundle (`window.UiAtoms`), or the published package from esm.sh with an import map. Use this for anything interactive.",
    "5. In a claude.ai artifact, prefer the Design System artifact published from [project/](project/): its previews already load the bundle and tokens.",
    "",
    "## Static HTML: a starting point",
    "",
    fence(
      "html",
      `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="${publicUrl("css/tilli.css")}">
</head>
<body>
  ${button?.html ?? ""}
</body>
</html>`,
    ),
    "",
    `Stylesheets: ${THEMES.map((t) => `[${code(`css/${t}.css`)}](css/${t}.css) (${Math.round(facts.css[t].bytes / 1024)} KB)`).join(", ")}. Each is that theme's own entry file compiled with every class the components and stories use. Switch with \`data-theme="dark"\` and \`data-contrast="high"\` on \`<html>\`. Fonts: the package ships none; the public site uses Sora, DM Sans and DM Mono from Google Fonts (see tokens.md).`,
    "",
    "## React in one page: a starting point",
    "",
    fence(
      "html",
      `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="${publicUrl("project/components/bundle.css")}">
  <script src="${publicUrl("project/components/lib/react.js")}"></script>
  <script src="${publicUrl("project/components/lib/react-dom.js")}"></script>
  <script src="${publicUrl("project/components/bundle.js")}"></script>
</head>
<body>
  <div id="root"></div>
  <script>
    const { Button } = window.${NAMESPACE};
    const h = React.createElement;
    ReactDOM.createRoot(document.getElementById("root")).render(h(Button, { variant: "brand" }, "Pay now"));
  </script>
</body>
</html>`,
    ),
    "",
    `The bundle (${Math.round(facts.bundle.bytes / 1024)} KB) is the working-tree source of every component with its dependencies, reading React ${facts.bundle.reactVersion} from \`window.React\`; its stylesheet maps \`data-theme\` to all four themes (\`tilli-light\` … \`beacon-dark\`, and \`light\`/\`dark\` for tilli). Base UI is \`window.${NAMESPACE}.BaseUI\`.`,
    "",
    "Or the published package from esm.sh (seen working with 1.2.1; one copy of React and Base UI as long as every URL carries the same `?deps`):",
    "",
    fence("html", esmImportMap(facts)),
    "",
    `The published ${facts.esm.version} has the older \`segmented-control\`; the \`SegmentedControl\` + \`SegmentedControlItem\` API documented here is in the working tree and the bundle.`,
    "",
    "## Themes",
    "",
    "| Theme | Stylesheet (static) | In the package | Modes |",
    "|---|---|---|---|",
    "| tilli (default) | `css/tilli.css` | `@tilli.dev/themes/tilli.css` | light, dark, high contrast |",
    "| neutral | `css/neutral.css` | `@tilli.dev/ui-atoms/styles.css` | light, dark, high contrast |",
    "| nudge | `css/nudge.css` | `@tilli.dev/themes/nudge.css` | light, dark, high contrast |",
    "| beacon | `css/beacon.css` | `@tilli.dev/themes/beacon.css` | light, dark, high contrast |",
    "",
    "## Components",
    "",
    "| Component | Import | Static HTML | Stories |",
    "|---|---|---|---|",
  );
  for (const c of model.components)
    out.push(
      `| [${c.name}](components/${c.dir}.md) | ${code(c.subpath)} | ${c.staticMode}${c.popup ? " (popup)" : ""} | ${c.storyFiles.reduce((n, f) => n + f.stories.length, 0)} |`,
    );
  out.push(
    "",
    "## Where the source is silent",
    "",
    ...facts.gaps.map((g) => `- ${g}`),
    "",
    "## Files",
    "",
    "- `README.md` (this file), `llms.txt` (index of every file), `index.html` (the same, for browsers), `guidelines.md`, `tokens.md`, `tokens.json`",
    "- `components/<name>.md`: one page per component",
    "- `css/<theme>.css`: the standalone stylesheets; `recipes/<name>.html`: each component's story markup on the tilli stylesheet",
    "- `project/`: the claude.ai Design System artifact, in that type's file format (bundle, previews, tokens, brand book)",
    "- `NOTICES.txt`: the licences of everything the stylesheets and the bundle contain",
    "",
    `${files.length} files in all. Regenerate with \`pnpm design-system\`; CI fails on a stale copy (\`pnpm design-system --check\`).`,
    "",
  );
  return out.join("\n");
}

export function llmsTxt(model: Model, files: string[]): string {
  const out: string[] = [
    "# tilli ui-atoms design system",
    "",
    `> React 19 + Tailwind CSS v4 components on Base UI (@tilli.dev/ui-atoms ${model.version}) with the tilli (default), neutral, nudge and beacon themes. Generated from the source of ${REPO_URL}; every file below is plain text.`,
    "",
    "Start with the README, then the guidelines and a component's page before using it.",
    "",
    "## Start here",
    "",
    `- [README](${publicUrl("README.md")}): what this is, how to use it, copy-paste starting points`,
    `- [Guidelines](${publicUrl("guidelines.md")}): the rules the repository documents`,
    `- [Tokens](${publicUrl("tokens.md")}): every token per theme, mode and contrast, with measured text contrast ([JSON](${publicUrl("tokens.json")}))`,
    "",
    "## Components",
    "",
    ...model.components.map(
      (c) =>
        `- [${c.name}](${publicUrl(`components/${c.dir}.md`)}): ${summary(c).replace(/`/g, "")}`,
    ),
    "",
    "## Static kit",
    "",
    ...THEMES.map(
      (t) =>
        `- [css/${t}.css](${publicUrl(`css/${t}.css`)}): the ${t} theme, compiled`,
    ),
    "",
    "## All files",
    "",
    ...files.filter((f) => f !== "llms.txt").map((f) => `- ${publicUrl(f)}`),
    "",
  ];
  return out.join("\n");
}

/** `/design-system/` on Pages: a directory URL needs an index.html. Links only. */
export function indexHtml(model: Model, files: string[]): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const link = (href: string, text = href) =>
    `<a href="${href}">${esc(text)}</a>`;
  const components = model.components.map(
    (c) =>
      `<li>${link(`components/${c.dir}.md`, c.name)} · ${link(`recipes/${c.dir}.html`, "static markup")}</li>`,
  );
  return `<!doctype html>
<!-- ${GENERATED_NOTE} -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>tilli ui-atoms design system</title>
<link rel="stylesheet" href="css/tilli.css">
<style>
  body { margin: 0 auto; max-width: 72ch; padding: 32px 24px; font-family: var(--font-body, ui-sans-serif, system-ui, sans-serif); line-height: 1.5; }
  a { color: var(--brand-foreground); }
  ul { padding-left: 20px; }
  p { color: var(--muted-foreground); }
</style>
</head>
<body>
<h1>tilli ui-atoms design system</h1>
<p>Generated from the source of ${link(REPO_URL, "tilli-pro/ui-atoms")} (@tilli.dev/ui-atoms ${model.version}). Every file is plain text; agents start at ${link("llms.txt")}.</p>
<ul>
<li>${link("README.md")}: what this is and how to use it</li>
<li>${link("guidelines.md")}, ${link("tokens.md")}, ${link("tokens.json")}</li>
<li>Stylesheets: ${THEMES.map((t) => link(`css/${t}.css`)).join(", ")}</li>
<li>${link("NOTICES.txt")}</li>
</ul>
<h2>Components</h2>
<ul>
${components.join("\n")}
</ul>
<p>${files.length} files.</p>
</body>
</html>
`;
}
