/**
 * The human- and agent-readable reference under `design-system/`: the entry README, one page
 * per component, the tokens, the guidelines excerpted from the docs, the static recipes and
 * the plain-text index.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  GENERATED_NOTE,
  NAMESPACE,
  PKG,
  STORYBOOK_DOCS,
  THEMES_PKG,
} from "./paths.js";
import {
  code,
  fence,
  mdEscape,
  sourceUrl,
  storyUrl,
  summary,
  usageNotes,
} from "./text.js";
import {
  type ContrastRow,
  hexOf,
  MODES,
  readReadablePairs,
  readTailwindTheme,
  resolveRadius,
  THEMES,
  type ThemeName,
} from "./tokens.js";
import type { Component, Model } from "./model.js";
import type { ExportRecord } from "./probe.js";

/**
 * Who a page is written for. `reference` is `design-system/`: it also serves static HTML
 * and the one-page bundle. `package` is the skill shipped inside the npm package, read by
 * an agent in a React app that has the package installed: no static markup, no bundle.
 */
export type Audience = "reference" | "package";

export const MD_HEADER = `<!-- ${GENERATED_NOTE} -->\n\n`;
const INLINE_MARKUP_LIMIT = 6000;

export interface Files {
  set(path: string, content: string | Buffer): void;
}

/** Shared facts every writer states the same way. */
export interface Facts {
  css: Record<ThemeName, { path: string; bytes: number }>;
  bundle: {
    path: string;
    bytes: number;
    react: string;
    reactDom: string;
    reactVersion: string;
  };
  contrast: ContrastRow[];
  rejected: { name: string; value: string; reason: string; where: string }[];
  gaps: string[];
  /** "text-sm (40 components), …" */
  typeUse: string;
  /** "data-disabled (30 components), …" */
  stateUse: string;
  /** the CDN experiment's import map, as observed working against the published package */
  esm: { version: string; baseUi: string; react: string };
}

// ---------------------------------------------------------------- component pages

function exportLine(e: ExportRecord): string {
  return `${code(e.name)} (${e.kind})`;
}

function variantsSection(c: Component): string {
  const out: string[] = [];
  for (const e of c.exports) {
    if (e.kind !== "variants" || !e.cva) continue;
    out.push(`### ${code(e.name)}`);
    const keys = Object.keys(e.cva.variants);
    if (keys.length === 0) out.push("No variant axes: one class set.");
    for (const key of keys) {
      const options = Object.keys(e.cva.variants[key] ?? {});
      const def = e.cva.defaultVariants[key];
      out.push(
        `- ${code(key)}: ${options.map((o) => (o === def ? `${code(o)} (default)` : code(o))).join(", ")}`,
      );
    }
    if (e.cva.compoundVariants)
      out.push(
        `- ${e.cva.compoundVariants} compound variant rule(s) refine combinations.`,
      );
    const sets: string[] = [`base: ${e.cva.base || "(none)"}`];
    for (const key of keys)
      for (const [option, cls] of Object.entries(e.cva.variants[key] ?? {}))
        if (cls) sets.push(`${key}=${option}: ${cls}`);
    out.push(
      "",
      "<details><summary>Class sets</summary>",
      "",
      fence("text", sets.join("\n")),
      "",
      "</details>",
      "",
    );
  }
  return out.join("\n");
}

function propsSection(c: Component): string {
  const out: string[] = [];
  for (const part of c.parts) {
    const props = part.props;
    if (!props) continue;
    const base = props.base.length
      ? props.base.map(code).join(" & ")
      : "nothing";
    out.push(`### ${code(part.name)}`);
    if (part.doc) out.push("", part.doc.split("\n").join(" "), "");
    out.push(
      props.own.length
        ? `Takes ${code(props.type)}: everything ${base} accepts, plus:`
        : `Takes ${code(props.type)}: ${base}, with nothing added by this package.`,
    );
    if (props.own.length) {
      out.push("", "| Prop | Type | Notes |", "|---|---|---|");
      for (const m of props.own)
        out.push(
          `| ${code(m.name + (m.optional ? "?" : ""))} | ${code(m.type)} | ${m.doc ? mdEscape(m.doc) : ""} |`,
        );
    }
    out.push("");
  }
  return out.join("\n");
}

/**
 * The entry's imports and each variants object's options as one code block. Indexers that
 * keep code blocks and drop tables (Context7) otherwise lose which parts exist, which
 * primitive and variants object belong to each, and the allowed option values.
 */
function importsBlock(c: Component): string {
  const lines: string[] = [];
  const names = c.parts.map((p) => p.name);
  if (names.length)
    lines.push(
      names.length <= 3
        ? `import { ${names.join(", ")} } from "${c.subpath}";`
        : `import {\n${names.map((n) => `  ${n},`).join("\n")}\n} from "${c.subpath}";`,
    );
  const unstyled = c.parts.flatMap((p) => (p.primitive ? [p.primitive] : []));
  if (unstyled.length)
    lines.push("", `// Unstyled parts, same entry: ${unstyled.join(", ")}`);
  for (const e of c.exports) {
    if (e.kind !== "variants" || !e.cva) continue;
    const used = c.parts
      .filter((p) => p.variants === e.name)
      .map((p) => p.name);
    const axes = Object.keys(e.cva.variants);
    lines.push(
      "",
      `// ${e.name}${used.length ? ` (the classes of ${used.join(", ")})` : ""}${axes.length ? "" : ": one class set, no options"}`,
    );
    for (const key of axes) {
      const options = Object.keys(e.cva.variants[key] ?? {});
      const def = e.cva.defaultVariants[key];
      // cva keys a boolean axis by the strings "true" and "false"; callers pass booleans.
      const literal = (o: unknown) =>
        o === "true" || o === "false" || typeof o === "boolean"
          ? String(o)
          : JSON.stringify(o);
      lines.push(
        `//   ${key}: ${options.map(literal).join(" | ")}${def === undefined ? "" : `, default ${literal(def)}`}`,
      );
    }
  }
  return lines.join("\n");
}

function partsTable(c: Component): string {
  const rows = [
    "| Part (styled) | Unstyled | Variants | Takes |",
    "|---|---|---|---|",
  ];
  for (const p of c.parts)
    rows.push(
      `| ${code(p.name)}${p.aliases.length ? ` (also ${p.aliases.map(code).join(", ")})` : ""} | ${p.primitive ? code(p.primitive) : ""} | ${p.variants ? code(p.variants) : ""} | ${p.props ? code(p.props.type) : ""} |`,
    );
  return rows.join("\n");
}

function storiesSection(c: Component, audience: Audience): string {
  const markup = audience === "reference";
  const out: string[] = [];
  for (const file of c.storyFiles) {
    for (const story of file.stories) {
      const render = c.renders.find(
        (r) => r.name === story.name && file.stories.includes(story),
      );
      out.push(`### ${story.name}${file.id !== c.dir ? ` (${file.id})` : ""}`);
      const links = [`[Storybook](${storyUrl(file.title ?? "", story.name)})`];
      out.push(links.join(" · "));
      if (story.description) out.push("", story.description);
      out.push("", fence("tsx", story.snippet));
      if (markup && render?.html) {
        if (render.html.length <= INLINE_MARKUP_LIMIT)
          out.push(
            "",
            "Static markup (rendered from this story):",
            "",
            fence("html", render.html),
          );
        else
          out.push(
            "",
            `Static markup: ${render.html.length} characters, in [the recipe page](../recipes/${c.dir}.html#${anchor(file.id, story.name)}).`,
          );
      }
      if (markup && render?.popup) {
        if (render.popup.length <= INLINE_MARKUP_LIMIT)
          out.push(
            "",
            "Popup markup (the story opened through its trigger):",
            "",
            fence("html", render.popup),
          );
        else
          out.push(
            "",
            `Popup markup: in [the recipe page](../recipes/${c.dir}.html#${anchor(file.id, story.name)}-open).`,
          );
      }
      if (markup && render?.error)
        out.push("", `Not rendered statically: ${render.error}`);
      out.push("");
    }
    if (file.helpers.trim())
      out.push(
        `<details><summary>Helpers and imports used by ${code(`${file.id}.stories.tsx`)}</summary>`,
        "",
        fence("tsx", `${file.imports}\n\n${file.helpers}`),
        "",
        "</details>",
        "",
      );
  }
  return out.join("\n");
}

const anchor = (file: string, story: string) =>
  `${file}--${story}`.toLowerCase();

export function componentPage(
  c: Component,
  facts: Facts,
  audience: Audience = "reference",
): string {
  const out: string[] = [MD_HEADER, `# ${c.name}`, ""];
  const meta = [
    `Import: ${code(`import { … } from "${c.subpath}"`)}`,
    ...(audience === "reference"
      ? [
          `In the bundle: ${code(`window.${NAMESPACE}.${c.parts[0]?.name ?? c.name}`)} and the other parts`,
          `Static HTML: ${c.staticMode === "complete" ? "complete (the markup is the component)" : "look-only (behaviour needs React)"}`,
        ]
      : []),
    `Source: [${code(`packages/ui-atoms/src/components/${c.dir}/`)}](${sourceUrl(`packages/ui-atoms/src/components/${c.dir}/index.tsx`)})`,
  ];
  out.push(meta.map((m) => `- ${m}`).join("\n"), "");
  out.push(summary(c), "");
  const notes = usageNotes(c);
  if (notes.length)
    out.push(
      "## Usage notes (from the stories)",
      "",
      ...notes.map((n) => `- ${n}`),
      "",
    );
  if (c.optionalPeer)
    out.push(
      "## Install",
      "",
      `Needs the optional peer ${code(c.optionalPeer)} (package README).`,
      "",
    );
  if (c.divergence)
    out.push(
      "## Upstream",
      "",
      `No upstream counterpart: ${c.divergence} (package README).`,
      "",
    );
  const imports = importsBlock(c);
  if (imports)
    out.push("## Imports and options", "", fence("tsx", imports), "");
  out.push("## Parts", "", partsTable(c), "");
  const extras = c.extras.filter((e) => e.kind !== "variants");
  if (extras.length)
    out.push(`Other exports: ${extras.map(exportLine).join(", ")}.`, "");
  const strayVariants = c.extras.filter((e) => e.kind === "variants");
  if (strayVariants.length)
    out.push(
      "Variants objects not tied to a part of the same name: " +
        strayVariants.map((e) => code(e.name)).join(", ") +
        ".",
      "",
    );
  if (c.types.length) out.push(`Types: ${c.types.map(code).join(", ")}.`, "");
  out.push("## data-slot values", "");
  const written = c.source.dataSlots;
  const seen = c.slotsSeen.filter((s) => !written.includes(s));
  out.push(
    `Written in the source: ${written.length ? written.map(code).join(", ") : "none"}.`,
  );
  if (seen.length)
    out.push(
      "",
      `Also seen in the rendered stories (from parts this component composes): ${seen.map(code).join(", ")}.`,
    );
  out.push("");
  const props = propsSection(c);
  if (props.trim()) out.push("## Props", "", props);
  const variants = variantsSection(c);
  if (variants.trim())
    out.push("## Variants, sizes and class sets", "", variants);
  out.push(
    "## Examples (from the Storybook stories)",
    "",
    storiesSection(c, audience),
  );
  if (c.source.header)
    out.push(
      "## Maintainers' notes (the source header, verbatim)",
      "",
      "Provenance and deliberate divergences, for anyone changing the component.",
      "",
      fence("text", c.source.header),
      "",
    );
  void facts;
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

// ---------------------------------------------------------------- recipes

const RECIPE_CHROME = `
  body { margin: 0; padding: 24px; font-family: var(--font-body, ui-sans-serif, system-ui, sans-serif); }
  .ds-head { max-width: 72ch; margin-bottom: 24px; }
  .ds-head h1 { margin: 0 0 4px; font-size: 20px; }
  .ds-head p { margin: 0; font-size: 13px; color: var(--muted-foreground); }
  .ds-recipe { margin: 0 0 32px; }
  .ds-recipe > h2 { margin: 0 0 8px; font-size: 13px; font-weight: 600; color: var(--muted-foreground); }
  .ds-canvas { position: relative; padding: 16px; border: 1px dashed var(--border); border-radius: 8px; }
  .ds-popup { display: flex; align-items: flex-start; }
`;

export function recipePage(c: Component, theme: ThemeName = "tilli"): string {
  const sections: string[] = [];
  for (const file of c.storyFiles)
    for (const story of file.stories) {
      const r = c.renders.find((x) => x.name === story.name);
      if (!r?.html) continue;
      const id = anchor(file.id, story.name);
      sections.push(
        `<section class="ds-recipe" id="${id}">\n<h2>${story.name}</h2>\n<div class="ds-canvas">${r.html}</div>\n</section>`,
      );
      if (r.popup)
        sections.push(
          `<section class="ds-recipe" id="${id}-open">\n<h2>${story.name}, open</h2>\n<div class="ds-canvas ds-popup">${r.popup}</div>\n</section>`,
        );
    }
  return `<!doctype html>
<!-- ${GENERATED_NOTE} -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${c.name} — static recipes</title>
<link rel="stylesheet" href="../css/${theme}.css">
<style>${RECIPE_CHROME}</style>
</head>
<body>
<header class="ds-head">
<h1>${c.name}</h1>
<p>Static markup rendered from the ${c.storyFiles.map((f) => `${f.id}.stories.tsx`).join(", ")} stories with the ${theme} stylesheet. ${c.staticMode === "complete" ? "The markup is complete: no script is needed." : "Look-only: the markup shows the rendered state; behaviour (opening, selecting, keyboard) needs the React route."} Set <code>data-theme="dark"</code> or <code>data-contrast="high"</code> on <code>&lt;html&gt;</code> to switch.</p>
</header>
<main>
${sections.join("\n")}
</main>
</body>
</html>
`;
}

// ---------------------------------------------------------------- tokens

export function tokensPage(
  model: Model,
  facts: Facts,
  audience: Audience = "reference",
): string {
  const t = model.tables;
  const out: string[] = [MD_HEADER, "# Tokens", ""];
  out.push(
    "Every colour token is a CSS custom property, written `oklch(L C H)` in the source. Hex is the sRGB equivalent, computed. The neutral theme is `packages/ui-atoms/src/styles/core.css`; tilli, nudge and beacon are `packages/themes/src/<theme>/tokens.css`.",
    "",
    `Themes are switched by \`data-theme\` (\`light\`, \`dark\`, \`system\`) and \`data-contrast\` (\`normal\`, \`high\`, \`system\`) on \`<html>\` or any element; which theme is chosen is which stylesheet is loaded (${audience === "reference" ? "`css/<theme>.css`" : "`@tilli.dev/ui-atoms/styles.css` for neutral, `@tilli.dev/themes/<theme>.css` for the others"}).`,
    "",
  );
  for (const theme of THEMES) {
    out.push(
      `## ${theme}`,
      "",
      `Source: ${code(t.sources[theme].replace(/^.*?(packages\/)/, "$1"))}.`,
      "",
    );
    out.push(
      "| Token | Light | Dark | High contrast light | High contrast dark |",
      "|---|---|---|---|---|",
    );
    const names = t.names.filter((n) => t.base[theme].light[n] !== undefined);
    for (const n of names) {
      const cell = (mode: "light" | "dark", high: boolean) => {
        const v = high ? t.contrast[theme][mode][n] : t.base[theme][mode][n];
        if (!v) return high ? "" : "—";
        return `${code(v)} ${hexOf(v) ?? ""}`;
      };
      out.push(
        `| ${code(`--${n}`)} | ${cell("light", false)} | ${cell("dark", false)} | ${cell("light", true)} | ${cell("dark", true)} |`,
      );
    }
    // The same values as the source's `@utility` sets, for readers that keep code blocks
    // and drop tables. The contrast sets hold only the tokens high contrast overrides.
    const set = (name: string, values: Record<string, string>) =>
      `@utility ${name} {\n${Object.entries(values)
        .map(([n, v]) => {
          const hex = hexOf(v);
          return `  --${n}: ${v};${hex ? ` /* ${hex} */` : ""}`;
        })
        .join("\n")}\n}`;
    out.push(
      "",
      "The same values as the token sets in the source (each also works as a class, to theme one subtree):",
      "",
      fence(
        "css",
        MODES.flatMap((mode) => [
          set(`theme-${theme}-${mode}`, t.base[theme][mode]),
          set(`theme-${theme}-contrast-${mode}`, t.contrast[theme][mode]),
        ]).join("\n\n"),
      ),
    );
    out.push("");
  }
  out.push("## Text contrast (computed)", "");
  out.push(
    "The text-on-surface pairs `packages/themes/__tests__/themes.test.ts` holds the themes to, measured here for every theme, mode and contrast setting (WCAG 2 ratio; 4.5 is the floor for body text). Below 4.5 is marked **low**.",
    "",
  );
  const pairs = readReadablePairs();
  const header = [
    "Text on surface",
    ...THEMES.flatMap((th) => MODES.map((m) => `${th} ${m}`)),
  ];
  out.push(
    `| ${header.join(" | ")} |`,
    `|${header.map(() => "---").join("|")}|`,
  );
  for (const p of pairs) {
    const cells = THEMES.flatMap((th) =>
      MODES.map((m) => {
        const row = facts.contrast.find(
          (r) =>
            r.theme === th &&
            r.mode === m &&
            !r.high &&
            r.text === p.text &&
            r.surface === p.surface,
        );
        const hi = facts.contrast.find(
          (r) =>
            r.theme === th &&
            r.mode === m &&
            r.high &&
            r.text === p.text &&
            r.surface === p.surface,
        );
        if (!row) return "";
        const fmt = (x: number) =>
          x < 4.5 ? `**${x.toFixed(2)} low**` : x.toFixed(2);
        return hi && hi.ratio !== row.ratio
          ? `${fmt(row.ratio)} (high: ${fmt(hi.ratio)})`
          : fmt(row.ratio);
      }),
    );
    out.push(
      `| ${code(p.text)} on ${code(p.surface)} | ${cells.join(" | ")} |`,
    );
  }
  out.push("");
  out.push("## Radius", "");
  out.push(
    `${code("--radius")}: ${code(t.radius)} on ${code(":root")} (core.css). The steps are defined from it:`,
    "",
  );
  for (const [name, expr] of t.radiusSteps)
    out.push(
      `- ${code(`--${name}`)} = ${code(expr)} → ${resolveRadius(expr, t.radius) ?? "?"} at a 16px root`,
    );
  out.push("");
  const tw = readTailwindTheme();
  out.push("## Spacing, type and shadows (Tailwind's theme)", "");
  out.push(
    `The package extends Tailwind's default theme, so spacing, the type scale, weights and shadows are Tailwind's: ${code(`--spacing: ${tw.get("spacing")}`)} (so ${code("p-4")} is 1rem).`,
    "",
  );
  out.push("| Step | Size | Line height |", "|---|---|---|");
  for (const step of ["xs", "sm", "base", "lg", "xl", "2xl", "3xl"])
    out.push(
      `| ${code(`text-${step}`)} | ${tw.get(`text-${step}`)} | ${tw.get(`text-${step}--line-height`)} |`,
    );
  out.push("");
  out.push(
    `Fonts are CSS variables the consumer sets: ${code("--font-header")}, ${code("--font-body")}, ${code("--font-mono")}, optional ${code("--font-button")}. The package ships no font files.`,
  );
  if (model.fonts.length)
    out.push(
      "",
      `The public site (${code("apps/pages/src/styles.css")}) sets them from Google Fonts:`,
      "",
      ...model.fonts.map(
        (f) => `- ${code(`--font-${f.name}`)}: ${code(f.stack)}`,
      ),
    );
  out.push("");
  if (audience === "reference")
    out.push(
      "## Values the artifact format cannot hold",
      "",
      "`theme-seeded` derives a whole theme from two colours with `color-mix()` and `var()`. Those values are computed in the browser, so `design-system/project/tokens.json` leaves them out:",
      "",
    );
  else
    out.push(
      "## Seeded themes",
      "",
      "`theme-seeded` derives a whole theme from two colours with `color-mix()` and `var()`. Those values are computed in the browser, so they have no literal value above:",
      "",
    );
  for (const r of facts.rejected)
    out.push(`- ${code(`--${r.name}`)} (${r.where}): ${r.reason}`);
  out.push("");
  return out.join("\n");
}

/** Machine-readable tokens: every theme, mode and contrast setting. */
export function tokensJson(model: Model, facts: Facts): string {
  const t = model.tables;
  const themes: Record<string, unknown> = {};
  for (const theme of THEMES) {
    const entry: Record<string, unknown> = {
      source: t.sources[theme].replace(/^.*?(packages\/)/, "$1"),
    };
    for (const mode of MODES) {
      entry[mode] = t.base[theme][mode];
      entry[`${mode}-high-contrast`] = t.contrast[theme][mode];
    }
    themes[theme] = entry;
  }
  return `${JSON.stringify(
    {
      $comment: GENERATED_NOTE,
      package: `@tilli.dev/ui-atoms@${model.version}`,
      defaultTheme: "tilli",
      themes,
      radius: {
        radius: t.radius,
        steps: Object.fromEntries(
          t.radiusSteps.map(([n, e]) => [
            n,
            { expr: e, px: resolveRadius(e, t.radius) },
          ]),
        ),
      },
      contrast: facts.contrast,
    },
    null,
    2,
  )}\n`;
}

// ---------------------------------------------------------------- guidelines

/** The Storybook docs pages, as written, minus their MDX imports. */
export function docsExcerpt(name: string): string {
  const text = readFileSync(join(STORYBOOK_DOCS, `${name}.mdx`), "utf8");
  return text
    .split("\n")
    .filter((l) => !/^import\s|^<Meta\b/.test(l))
    .join("\n")
    .replace(/\]\(\?path=[^)]*\)/g, "]")
    .trim();
}

export function guidelinesPage(model: Model): string {
  const out: string[] = [MD_HEADER, "# Guidelines", ""];
  out.push(
    "Everything below is the repository's own documentation, gathered in one place: the Storybook docs pages (`apps/storybook/src/docs/`), the package and themes READMEs, and the comments in the token files. Nothing here is written for this reference.",
    "",
  );
  for (const page of [
    "introduction",
    "installation",
    "styling-and-tokens",
    "theming",
    "accessibility",
  ]) {
    const body = docsExcerpt(page);
    out.push(
      body.replace(
        /^(#+) /gm,
        (_m, h: string) => `${"#".repeat(Math.min(6, h.length + 1))} `,
      ),
      "",
    );
  }
  out.push("## The palettes, in the token files' own words", "");
  for (const theme of ["tilli", "nudge", "beacon"] as const) {
    const css = readFileSync(
      join(THEMES_PKG, "src", theme, "tokens.css"),
      "utf8",
    );
    const comment = /\/\*([\s\S]*?)\*\//.exec(css)?.[1] ?? "";
    out.push(
      `### ${theme}`,
      "",
      fence(
        "text",
        comment
          .split("\n")
          .map((l) => l.replace(/^\s*\*\s?/, ""))
          .join("\n")
          .trim(),
      ),
      "",
    );
  }
  out.push(
    "## Components without an upstream counterpart (package README)",
    "",
  );
  const readme = readFileSync(join(PKG, "README.md"), "utf8");
  const i = readme.indexOf("## Components without an upstream counterpart");
  if (i !== -1)
    out.push(readme.slice(i).split("\n").slice(1).join("\n").trim(), "");
  void model;
  return out.join("\n");
}
