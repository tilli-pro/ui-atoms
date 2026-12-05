/**
 * The claude.ai "Design System" artifact tree, `design-system/project/**`, in the type's
 * file format: the index, tokens.json, tokens.css, the brand book and its sections, one
 * README and live preview per component, the bundle, its stylesheet and types, the React
 * runtime it needs, the logos and the cover.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { colorValueProblem } from "./color.js";
import { type FontFace, fontFaceCss, fontRecords } from "./fonts.js";
import {
  BRAND_ASSETS,
  GENERATED_NOTE,
  NAMESPACE,
  PKG_DIST,
  PKG_SRC,
  STORYBOOK_DOCS,
} from "./paths.js";
import { docsExcerpt, type Facts } from "./reference.js";
import {
  code,
  fence,
  mdEscape,
  storyUrl,
  summary,
  usageNotes,
} from "./text.js";
import {
  MODES,
  readTailwindTheme,
  resolveRadius,
  THEMES,
  type ThemeName,
} from "./tokens.js";
import type { Component, Model } from "./model.js";

export const TITLE = "tilli ui-atoms";
export const THEME_IDS: {
  id: string;
  theme: ThemeName;
  mode: "light" | "dark";
  name: string;
}[] = THEMES.flatMap((theme) =>
  MODES.map((mode) => ({
    id: `${theme}-${mode}`,
    theme,
    mode,
    name: `${theme === "tilli" ? "tilli" : theme.charAt(0).toUpperCase() + theme.slice(1)} ${mode}`,
  })),
);

// ---------------------------------------------------------------- token usage, from source

/** `| \`--token\` | Use | … |` rows in the theming docs and the themes README. */
function documentedUses(): Map<string, string> {
  const out = new Map<string, string>();
  const texts = [
    readFileSync(join(STORYBOOK_DOCS, "theming.mdx"), "utf8"),
    readFileSync(join(PKG_SRC, "..", "..", "themes", "README.md"), "utf8"),
  ];
  for (const text of texts)
    for (const m of text.matchAll(/^\|\s*`--([\w-]+)`\s*\|\s*([^|]+?)\s*\|/gm))
      if (!out.has(m[1] as string))
        out.set(m[1] as string, (m[2] as string).trim());
  // The spectrum table documents green; the same four roles hold for every hue.
  const roles = new Map<string, string>();
  for (const [token, use] of out) {
    const m = /^spectrum-green(-to|-contrast|-foreground)?$/.exec(token);
    if (m) roles.set(m[1] ?? "", use);
  }
  return Object.assign(out, { roles });
}

const UTILITY =
  /^(bg|text|border|ring|outline|fill|stroke|from|to|via|shadow|divide|ring-offset|placeholder|caret|accent|decoration|inset-shadow)-/;

/** For each token, the utilities that read it and the components that use them. */
function utilityUse(model: Model): Map<string, Map<string, Set<string>>> {
  const out = new Map<string, Map<string, Set<string>>>();
  const tokens = [...model.tables.names].sort((a, b) => b.length - a.length);
  for (const c of model.components) {
    const text = c.source.files
      .map((f) => readFileSync(join(PKG_SRC, "components", c.dir, f), "utf8"))
      .join("\n");
    for (const m of text.matchAll(/[\w:[\]&*>=@/.-]+/g)) {
      const cls = (m[0].split(":").pop() ?? "").replace(/^!|!$/g, "");
      const u = UTILITY.exec(cls);
      if (!u) continue;
      const rest = cls.slice((u[0] as string).length).split("/")[0] as string;
      const token = tokens.find((t) => rest === t);
      if (!token) continue;
      const byUtility = out.get(token) ?? new Map<string, Set<string>>();
      const set = byUtility.get(`${u[1]}-`) ?? new Set<string>();
      set.add(c.name);
      byUtility.set(`${u[1]}-`, set);
      out.set(token, byUtility);
    }
  }
  return out;
}

function listNames(names: Set<string>, max = 5): string {
  const all = [...names].sort();
  return all.length <= max
    ? all.join(", ")
    : `${all.slice(0, max).join(", ")} and ${all.length - max} more`;
}

function colorUsage(
  token: string,
  model: Model,
  facts: Facts,
  docs: Map<string, string> & { roles?: Map<string, string> },
  uses: ReturnType<typeof utilityUse>,
): string {
  const parts: string[] = [];
  const spectrum = /^spectrum-([a-z]+)(-to|-contrast|-foreground)?$/.exec(
    token,
  );
  if (docs.has(token)) parts.push(docs.get(token) as string);
  else if (spectrum && docs.roles?.get(spectrum[2] ?? ""))
    parts.push(docs.roles.get(spectrum[2] ?? "") as string);
  if (spectrum) parts.push("Beacon theme only.");
  const asText = facts.contrast.filter((r) => r.text === token && !r.high);
  if (asText.length) {
    const surfaces = [...new Set(asText.map((r) => r.surface))];
    const min = asText.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    const low = asText.filter((r) => r.ratio < 4.5);
    parts.push(
      `Text on ${surfaces.join(", ")}: lowest ${min.ratio.toFixed(2)}:1 (${min.theme}-${min.mode}).${low.length ? ` Below 4.5:1 in ${low.map((r) => `${r.theme}-${r.mode} on ${r.surface} (${r.ratio.toFixed(2)})`).join(", ")}: the source's own value, kept.` : ""}`,
    );
  }
  const u = uses.get(token);
  if (u) {
    const byUtility = [...u].map(
      ([util, comps]) => `${util} in ${listNames(comps)}`,
    );
    parts.push(`Used as ${byUtility.join("; ")}.`);
  }
  const hc = THEMES.filter((t) =>
    MODES.some((m) => model.tables.contrast[t][m][token] !== undefined),
  );
  if (hc.length)
    parts.push(
      'Raised under data-contrast="high" (see the high-contrast section).',
    );
  const text = parts.join(" ");
  return text.length > 1000 ? `${text.slice(0, 997)}...` : text;
}

// ---------------------------------------------------------------- tokens.json / tokens.css

export function artifactTokens(
  model: Model,
  facts: Facts,
  fonts: FontFace[] = [],
): { json: unknown; css: string } {
  const t = model.tables;
  const docs = documentedUses();
  const uses = utilityUse(model);
  const colorTokens = t.names.map((name) => {
    const value: Record<string, string> = {};
    for (const id of THEME_IDS) {
      const v = t.base[id.theme][id.mode][name];
      // Only literals: the format drops var(), color-mix() and named colours.
      if (v !== undefined && !colorValueProblem(v)) value[id.id] = v;
    }
    return { name, value, usage: colorUsage(name, model, facts, docs, uses) };
  });
  const tw = readTailwindTheme();
  const classUse = (re: RegExp) => {
    const out = new Map<string, Set<string>>();
    for (const c of model.components) {
      const text = c.source.files
        .map((f) => readFileSync(join(PKG_SRC, "components", c.dir, f), "utf8"))
        .join("\n");
      for (const m of text.matchAll(re)) {
        const set = out.get(m[1] as string) ?? new Set<string>();
        set.add(c.name);
        out.set(m[1] as string, set);
      }
    }
    return out;
  };
  const rounded = classUse(
    /\brounded(?:-[tblrse]{1,2})?-(sm|md|lg|xl|2xl|full)\b/g,
  );
  const radiusTokens = [
    {
      name: "radius",
      value: t.radius,
      usage:
        "The base radius on :root (core.css); every step below is computed from it.",
    },
    ...t.radiusSteps.map(([name, expr]) => {
      const step = name.replace("radius-", "");
      const used = rounded.get(step);
      return {
        name,
        value: resolveRadius(expr, t.radius) ?? expr,
        usage: `${expr} at a 16px root (rounded-${step}).${used ? ` Used by ${listNames(used)}.` : ""}`,
      };
    }),
  ];
  const textUse = classUse(/\btext-(xs|sm|base|lg|xl|2xl|3xl)\b/g);
  const lineHeight = (expr: string | undefined) => {
    const m = /^calc\(([\d.]+) \/ ([\d.]+)\)$/.exec(expr ?? "");
    return m
      ? Math.round((Number(m[1]) / Number(m[2])) * 10000) / 10000
      : undefined;
  };
  const styles = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl"]
    .filter((s) => textUse.has(s))
    .map((s) => ({
      // `type-`, not `text-`: tokens.css turns each name into a class, and an unlayered
      // `.text-lg` would override Tailwind's own utility on every component.
      name: `type-${s}`,
      fontSize: tw.get(`text-${s}`) as string,
      lineHeight: lineHeight(tw.get(`text-${s}--line-height`)) ?? 1.5,
      fontWeight: 400,
      usage: `Tailwind's text-${s}. Used by ${listNames(textUse.get(s) as Set<string>)}.`,
    }));
  const shadowUse = classUse(/\bshadow-(2xs|xs|sm|md|lg|xl|2xl)\b/g);
  const shadows = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"]
    .filter((s) => shadowUse.has(s))
    .map((s) => ({
      name: `shadow-${s}`,
      value: tw.get(`shadow-${s}`) as string,
      usage: `Tailwind's shadow-${s}; components often lower its opacity (shadow-${s}/5). Used by ${listNames(shadowUse.get(s) as Set<string>)}.`,
    }));
  const families: Record<string, string> = {};
  for (const f of model.fonts) families[f.name] = f.stack;
  const headings = families.header ? headingStyles(model, tw, lineHeight) : [];
  const json = {
    name: TITLE,
    version: 1,
    meta: {
      source: "github",
      repo: "tilli-pro/ui-atoms",
      ref: "main",
      package: "packages/ui-atoms",
      packageVersion: model.version,
      themesVersion: model.themesVersion,
      paths: {
        tokens: [
          "packages/ui-atoms/src/styles/core.css",
          ...(["tilli", "nudge", "beacon"] as const).map(
            (th) => `packages/themes/src/${th}/tokens.css`,
          ),
        ],
        fonts: ["apps/pages/src/styles.css"],
        assets: model.brandAssets.map((a) => `assets/${a}`),
        docs: [
          "apps/storybook/src/docs",
          "packages/ui-atoms/README.md",
          "packages/themes/README.md",
        ],
      },
      generator: "scripts/design-system (pnpm design-system)",
    },
    color: {
      themes: THEME_IDS.map((x) => ({ id: x.id, name: x.name })),
      tokens: colorTokens,
    },
    type: {
      fonts: fontRecords(fonts),
      families,
      groups: [
        ...(headings.length
          ? [{ name: "Headings", family: "header", styles: headings }]
          : []),
        ...(styles.length
          ? [{ name: "Text scale", family: "body", styles }]
          : []),
      ],
    },
    spacing: {
      tokens: [
        {
          name: "spacing",
          value: tw.get("spacing") as string,
          usage:
            "Tailwind's spacing unit: every p-, m-, gap-, h- and w- step is a multiple of it (p-4 = 1rem).",
        },
      ],
    },
    radius: { tokens: radiusTokens },
    shadow: { tokens: shadows },
  };
  // tokens.css, laid out as the format's "tokens.css as compiled".
  const css: string[] = [`/* ${TITLE} — generated from tokens.json */`];
  const first = THEME_IDS[0] as (typeof THEME_IDS)[number];
  for (const id of THEME_IDS) {
    const selector =
      id === first
        ? `:root, [data-theme="${id.id}"]`
        : `[data-theme="${id.id}"]`;
    const decls = colorTokens
      .filter((tok) => tok.value[id.id] !== undefined)
      .map((tok) => `  --${tok.name}: ${tok.value[id.id]};`);
    css.push(`${selector} {`, ...decls, "}");
  }
  css.push(":root {");
  for (const s of json.spacing.tokens) css.push(`  --${s.name}: ${s.value};`);
  for (const r of radiusTokens) css.push(`  --${r.name}: ${r.value};`);
  for (const [key, stack] of Object.entries(families))
    css.push(`  --font-${key}: ${stack};`);
  css.push("}");
  for (const s of headings)
    css.push(
      `.${s.name} { font-family: var(--font-header); font-size: ${s.fontSize}; line-height: ${s.lineHeight}; font-weight: ${s.fontWeight}; }`,
    );
  for (const s of styles)
    css.push(
      `.${s.name} { font-family: var(--font-body); font-size: ${s.fontSize}; line-height: ${s.lineHeight}; font-weight: ${s.fontWeight}; }`,
    );
  css.push(...fontFaceCss(fonts));
  return { json, css: `${css.join("\n")}\n` };
}

/** One type style per size that title parts set with `font-heading`, from their class strings. */
function headingStyles(
  model: Model,
  tw: Map<string, string>,
  lineHeight: (expr: string | undefined) => number | undefined,
) {
  const WEIGHT: Record<string, number> = {
    medium: 500,
    semibold: 600,
    bold: 700,
  };
  const found = new Map<
    string,
    { weight: number; leading: number | undefined; users: Set<string> }
  >();
  for (const c of model.components)
    for (const file of c.source.files) {
      const text = readFileSync(
        join(PKG_SRC, "components", c.dir, file),
        "utf8",
      );
      for (const m of text.matchAll(/"([^"]*\bfont-heading\b[^"]*)"/g)) {
        const classes = (m[1] as string).split(/\s+/);
        const size = classes.find((x) =>
          /^text-(xs|sm|base|lg|xl|2xl|3xl)$/.test(x),
        );
        const weight = classes
          .map((x) => WEIGHT[x.replace(/^font-/, "")])
          .find(Boolean);
        if (!(size && weight)) continue;
        const entry = found.get(size) ?? {
          weight,
          leading: classes.includes("leading-none") ? 1 : undefined,
          users: new Set<string>(),
        };
        entry.users.add(c.name);
        found.set(size, entry);
      }
    }
  return [...found]
    .sort(
      ([a], [b]) =>
        Number.parseFloat(tw.get(b) ?? "0") -
        Number.parseFloat(tw.get(a) ?? "0"),
    )
    .map(([size, e]) => ({
      name: `heading-${size.replace("text-", "")}`,
      fontSize: tw.get(size) as string,
      lineHeight:
        e.leading ?? lineHeight(tw.get(`${size}--line-height`)) ?? 1.5,
      fontWeight: e.weight,
      usage: `Titles of ${listNames(e.users)} (${size}).`,
    }));
}

// ---------------------------------------------------------------- previews

const PREVIEW_SKIP = /interactive|keyboard|clipboard/i;

/** Up to four stories per component: the file's order, skipping play-driven and keyboard stories. */
export function previewStories(c: Component): { file: string; name: string }[] {
  const out: { file: string; name: string }[] = [];
  for (const file of c.storyFiles)
    for (const s of file.stories) {
      if (s.hasPlay || PREVIEW_SKIP.test(s.name)) continue;
      const r = c.renders.find((x) => x.name === s.name);
      if (r?.error) continue;
      out.push({ file: file.id, name: s.name });
    }
  return out.slice(0, 4);
}

export function previewHtml(
  c: Component,
  compiled: string,
  height: number,
): string {
  const list = previewStories(c);
  const runtime = `
(function () {
  var R = window.React, h = R.createElement, S = window.__dsStories;
  var Boundary = (function (Base) {
    function B(p) { Base.call(this, p); this.state = { error: null }; }
    B.prototype = Object.create(Base.prototype); B.prototype.constructor = B;
    B.getDerivedStateFromError = function (error) { return { error: error }; };
    B.prototype.render = function () { return this.state.error ? h("p", { className: "ds-preview-error" }, String(this.state.error.message || this.state.error)) : this.props.children; };
    return B;
  })(R.Component);
  function story(file, name) {
    var mod = S[file], meta = mod["default"] || {}, s = mod[name];
    var args = Object.assign({}, meta.args || {}, s.args || {});
    var ctx = { args: args, parameters: Object.assign({}, meta.parameters || {}, s.parameters || {}), globals: {}, name: name };
    var render = s.render || meta.render;
    var base = function () { return render ? render(args, ctx) : h(meta.component, args); };
    var decorators = (s.decorators || []).concat(meta.decorators || []);
    return decorators.reduce(function (Inner, d) { return function () { return d(function () { return h(Inner); }, ctx); }; }, base);
  }
  var list = ${JSON.stringify(list)};
  var root = document.getElementById("root");
  ReactDOM.createRoot(root).render(h(R.Fragment, null, list.map(function (x) {
    return h("section", { key: x.file + x.name, className: "ds-preview-story" },
      h("p", { className: "ds-preview-label" }, x.name),
      h(Boundary, null, h(story(x.file, x.name))));
  })));
  ${
    c.popup
      ? `setTimeout(function () {
    var t = root.querySelector('[data-slot$="-trigger"], [data-slot="button"]');
    if (!t) return;
    ${c.dir === "tooltip" || c.dir === "preview-card" ? 't.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })); t.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); t.focus();' : c.dir === "context-menu" ? 't.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));' : "t.click();"}
  }, 150);`
      : ""
  }
})();`;
  return `<!-- @dsCard group="Components" height=${height} -->
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${c.name} — preview</title></head>
<body>
<div id="root" class="ds-preview"></div>
<script>
${compiled.trim()}
${runtime.trim()}
</script>
</body>
</html>
`;
}

export const PREVIEW_CSS = `
/* Preview chrome for the artifact's component cards (not part of the package). */
.ds-preview { display: flex; flex-direction: column; gap: 20px; padding: 16px; }
.ds-preview-label { margin: 0 0 8px; font: 500 11px/16px var(--font-body, ui-sans-serif, system-ui, sans-serif); color: var(--muted-foreground); }
.ds-preview-error { margin: 0; font-size: 12px; color: var(--destructive-foreground); }
`;

// ---------------------------------------------------------------- component READMEs

export function componentReadme(c: Component): string {
  const out: string[] = [`# ${c.name}`, ""];
  out.push(summary(c));
  const notes = usageNotes(c);
  if (notes.length)
    out.push("", "## When to use", "", ...notes.map((n) => `- ${n}`));
  out.push("", "## What you supply", "");
  out.push(
    `- The parts, composed as in the example below: ${c.parts.map((p) => code(p.name)).join(", ")}${c.parts.length ? "" : "(none)"}. Each is on ${code(`window.${NAMESPACE}`)} under the same name; in an app, import them from ${code(c.subpath)}.`,
  );
  out.push(
    `- Every part also comes unstyled (${code("<Part>Primitive")}, behaviour and ${code("data-slot")} only) and as its class set (${code("<part>Variants")}), where the package exports one.`,
  );
  if (c.optionalPeer)
    out.push(
      `- In an app, the optional peer ${code(c.optionalPeer)}; the bundle already includes it.`,
    );
  const own = c.parts.filter((p) => p.props?.own.length);
  if (own.length) {
    out.push("", "## Props this package adds", "");
    for (const p of own) {
      out.push(
        `${code(p.name)} (on top of ${(p.props?.base ?? []).map(code).join(" & ") || "its base"}):`,
        "",
      );
      for (const m of p.props?.own ?? [])
        out.push(
          `- ${code(`${m.name}${m.optional ? "?" : ""}: ${m.type}`)}${m.doc ? ` — ${m.doc.replace(/\s+/g, " ")}` : ""}`,
        );
      out.push("");
    }
  }
  const variants = c.exports.filter(
    (e) => e.kind === "variants" && e.cva && Object.keys(e.cva.variants).length,
  );
  if (variants.length) {
    out.push("## Variants", "");
    for (const v of variants)
      for (const [key, options] of Object.entries(v.cva?.variants ?? {}))
        out.push(
          `- ${code(v.name)} ${code(key)}: ${Object.keys(options)
            .map((o) =>
              v.cva?.defaultVariants[key] === o ? `${o} (default)` : o,
            )
            .join(", ")}`,
        );
    out.push("");
  }
  const first = c.storyFiles[0]?.stories[0];
  if (first) {
    out.push(
      "## Example",
      "",
      `The ${code(first.name)} story ([Storybook](${storyUrl(c.storyFiles[0]?.title ?? "", first.name)})):`,
      "",
      fence("tsx", first.snippet),
      "",
    );
  }
  out.push(
    `The full reference (every story, class set and static markup) is design-system/components/${c.dir}.md in the repository.`,
  );
  return `${out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
}

// ---------------------------------------------------------------- the brand book and its sections

export function brandBook(
  model: Model,
  facts: Facts,
  withFonts = false,
): string {
  const t = model.tables;
  const tilliLight = t.base.tilli.light;
  const brandHex = facts.contrast.length ? "" : "";
  void brandHex;
  const out: string[] = [];
  out.push(
    `React 19 and Tailwind CSS v4 components on Base UI, with four themes. Default to the **tilli** theme (${code("tilli-light")} / ${code("tilli-dark")}); neutral, nudge and beacon are the others. Every rule below is taken from the repository's own documentation and token files; where they say nothing, this book says nothing.`,
    "",
    "## Using this system",
    "",
    `- Components are ${code(`window.${NAMESPACE}`)} (${model.components.length} components, every part as a named export, flat: ${code(`${NAMESPACE}.Button`)}, ${code(`${NAMESPACE}.DialogPopup`)}). Base UI itself is ${code(`${NAMESPACE}.BaseUI`)}, for the ${code("render")} targets some components expect (a segmented control renders into ${code("BaseUI.Radio.Root")} items, for example).`,
    "- Every part comes in three flavours: the styled part (`DialogPopup`), the unstyled primitive with its `data-slot` (`DialogPopupPrimitive`), and the cva class set (`dialogPopupVariants`).",
    "- Compose with the `render` prop, not wrappers: `<SegmentedControlItem render={<Radio.Root value=\"week\" />}>` puts the item's look on Base UI's radio.",
    '- Style a part by its `data-slot` (`[data-slot="button"]`), never by its generated classes.',
    `- Themes switch by attribute: ${code('data-theme="tilli-light"')} … ${code('data-theme="beacon-dark"')} on ${code("<html>")} in this system's previews; in an app, ${code('data-theme="light" | "dark" | "system"')} with the theme's stylesheet loaded. ${code('data-contrast="high"')} raises muted text, borders and inputs.`,
    "",
    "## Visual foundations",
    "",
    "### Colour",
    "",
    "- `--primary` stays neutral (the brand is separate from it). It fills the default button and every neutral action.",
    "- The brand is three tokens beside it: `--brand` (solid fills and tints, the same blue in light and dark), `--brand-foreground` (brand-coloured text and icons on a surface, lighter in dark) and `--brand-illustration` (illustration and gradients only, never behind text).",
    `- ${code('<Button variant="brand">')} is the one component that uses the brand fill, with white text. Keep it to one per view.`,
    "- Status has its own pairs: `--destructive`, `--success`, `--warning`, `--info` fill; their `-foreground` tokens are the colour as text on `background` and `card`.",
    "- Surfaces: \`--background\` (page), \`--card\`, \`--popover\`, \`--muted\`, \`--secondary\`, \`--accent\`, \`--sidebar\`. Text: \`--foreground\` on all of them, \`--muted-foreground\` for secondary text.",
    `- The tilli palette (token file comment): one blue, ${code(tilliLight.brand ?? "")}, carries actions and information; greys carry a faint blue cast (hue 258) so they sit with the wordmark; cyan (\`--brand-illustration\`) is kept for illustration.`,
    "- Nudge: navy `--primary` (#050F3F), its blue `--brand` (#0077CC) for brand, information and the focus ring, the logo's green as `--brand-illustration` only.",
    "- Beacon is tilli plus a spectrum (violet, pink, orange, yellow, green, cyan, slate) for telling an application's sections apart. Use `--spectrum-<hue>-contrast` on a fill, never white; the spectrum is identity, never state; blue is not in it.",
    "- Every colour is `oklch(L C H)` inside sRGB.",
    "",
    "### Type",
    "",
    `- Fonts are consumer-provided CSS variables: ${code("--font-header")} (h1–h3), ${code("--font-body")} (everything else), ${code("--font-mono")} (code), optional ${code("--font-button")}. The npm package ships no font files.`,
    ...(model.fonts.length
      ? [
          `- The public site sets them to ${model.fonts.map((f) => `${f.stack.split(",")[0]} (${f.name})`).join(", ")}, from Google Fonts; the tilli wordmark is drawn in Sora SemiBold. Set headings in Sora and everything else in DM Sans.`,
          withFonts
            ? "- This system carries those faces as files in `fonts/` (latin and latin-ext; SIL Open Font License 1.1, see `components/NOTICES.txt`), declared by `@font-face` in `tokens.css`. Load `tokens.css`, or copy the files, to get them."
            : "- This system names the families and carries no font files: load the three faces from Google Fonts, or supply your own.",
          "- Title parts (`DialogTitle`, `CardTitle` and the like) are set in `--font-header` through the class `font-heading`; use `font-heading` (or `font-header`) for your own headings.",
        ]
      : []),
    `- Sizes are Tailwind's scale. By how many components use each: ${facts.typeUse}.`,
    "",
    "### Shape, space, depth",
    "",
    `- One base radius, ${code(`--radius: ${t.radius}`)}; \`rounded-sm\` to \`rounded-xl\` are computed from it (${t.radiusSteps.map(([n, e]) => `${n} ${resolveRadius(e, t.radius)}`).join(", ")}).`,
    "- Spacing is Tailwind's 0.25rem unit. The default button is `h-8`.",
    "- Shadows are Tailwind's, mostly at low opacity (`shadow-xs/5`).",
    "- Focus is a 2px `--ring` ring (`focus-visible:ring-2`). Disabled is 64% opacity (`opacity-64`).",
    `- State is styled by the data attributes the parts carry. The most used in the class strings: ${facts.stateUse}.`,
    "",
    "## Iconography",
    "",
    `- Components use lucide-react icons (${model.icons.length} of them, e.g. ${model.icons.slice(0, 6).join(", ")}). Use lucide for your own icons too; an icon inside a button is sized by the button (\`size-4\`).`,
    "- `@tilli.dev/icons` is a scaffold with no icons yet.",
    "- The tilli mark and wordmark are in Logos. Draw no other logo. To build the lockup in markup, follow the Mark and wordmark section: the word `tilli` in lowercase Sora SemiBold beside the two-stroke mark.",
    "",
    "## Content",
    "",
    "The repository documents no voice, tone or casing rules.",
    "",
    "---",
    "",
    "Not synced: no rules for voice and tone; high-contrast values are not separate themes (the format allows eight, and the four themes in light and dark fill them), they are in the high-contrast section and apply through `data-contrast=\"high\"`; `theme-seeded`'s computed values (`color-mix()`, `var()`) are not tokens. Components: all built, through the package's own source (React 19, bundled).",
  );
  return `${out.join("\n")}\n`;
}

export function sectionTheming(): string {
  return `${docsExcerpt("theming")}\n`;
}

export function sectionContrast(model: Model, facts: Facts): string {
  const out: string[] = ["# High contrast and accessibility", ""];
  out.push(
    docsExcerpt("accessibility").replace(/^# Accessibility\n*/m, ""),
    "",
  );
  out.push("## What high contrast changes", "");
  out.push(
    '`data-contrast="high"` overrides three tokens per theme and mode. This system\'s previews honour it under every `data-theme` id.',
    "",
  );
  out.push("| Theme | Mode | Token | Normal | High |", "|---|---|---|---|---|");
  for (const theme of THEMES)
    for (const mode of MODES)
      for (const [token, value] of Object.entries(
        model.tables.contrast[theme][mode],
      ))
        out.push(
          `| ${theme} | ${mode} | ${code(`--${token}`)} | ${code(model.tables.base[theme][mode][token] ?? "")} | ${code(value)} |`,
        );
  out.push("", "## Text contrast, measured", "");
  out.push(
    "The lowest ratio of each text token on the surfaces the themes test holds it to, per theme id (normal contrast):",
    "",
  );
  const texts = [...new Set(facts.contrast.map((r) => r.text))];
  out.push(
    `| Text | ${THEME_IDS.map((x) => x.id).join(" | ")} |`,
    `|---|${THEME_IDS.map(() => "---").join("|")}|`,
  );
  for (const text of texts) {
    const cells = THEME_IDS.map((x) => {
      const rows = facts.contrast.filter(
        (r) =>
          r.text === text &&
          r.theme === x.theme &&
          r.mode === x.mode &&
          !r.high,
      );
      if (!rows.length) return "";
      const min = Math.min(...rows.map((r) => r.ratio));
      return min < 4.5 ? `**${min.toFixed(2)}**` : min.toFixed(2);
    });
    out.push(`| ${code(text)} | ${cells.join(" | ")} |`);
  }
  out.push(
    "",
    "Bold is below 4.5:1: the source's own value, reported rather than re-tinted.",
    "",
  );
  return `${out.join("\n")}\n`;
}

export function sectionStatic(facts: Facts): string {
  return `# Static HTML (no React)

Each theme compiles to one standalone stylesheet with every class the components and their stories use: ${THEMES.map((t) => code(`css/${t}.css`)).join(", ")} in the repository's \`design-system/\` folder (served at https://tilli-pro.github.io/ui-atoms/design-system/css/tilli.css). Link one; switch mode and contrast with \`data-theme\` and \`data-contrast\` on \`<html>\`.

Every component's reference page carries the markup its stories render, with the classes and \`data-slot\` attributes the React component writes. Components marked **complete** (Badge, Card, Button and other presentational parts) need nothing else. Components marked **look-only** show their rendered state; opening, selecting and keyboard behaviour need the React route.

Only classes that appear in the components or the stories are compiled. For your own layout, use those (flex, gap, padding steps the stories use) or plain CSS on the tokens (\`var(--background)\`, \`var(--border)\`).
${facts.gaps.length ? "" : ""}`;
}

export function sectionReact(facts: Facts): string {
  return `# React in a single page

Two routes, both seen working:

**This system's bundle.** Load the React 19 runtime, then the bundle, then mount with \`React.createElement\`:

${fence(
  "html",
  `<link rel="stylesheet" href="components/bundle.css">
<script src="components/lib/react.js"></script>
<script src="components/lib/react-dom.js"></script>
<script src="components/bundle.js"></script>
<script>
  const { Button, Dialog, DialogTrigger, DialogPopup, DialogHeader, DialogTitle, DialogDescription } = window.${NAMESPACE};
  const h = React.createElement;
  ReactDOM.createRoot(document.getElementById("root")).render(
    h(Dialog, null,
      h(DialogTrigger, { render: h(Button, { variant: "outline" }) }, "Open"),
      h(DialogPopup, null,
        h(DialogHeader, null,
          h(DialogTitle, null, "Dialog Title"),
          h(DialogDescription, null, "This is a dialog description.")))));
</script>`,
)}

React is ${facts.bundle.reactVersion} built from the installed packages (React 19 ships no UMD build).

**The published package from esm.sh**, pinned, with one copy of React and Base UI (observed working with \`@tilli.dev/ui-atoms@${facts.esm.version}\`):

${fence("html", esmImportMap(facts))}

The published ${facts.esm.version} predates this system in places: its \`segmented-control\` is the older API, not the \`SegmentedControl\` + \`SegmentedControlItem\` with \`render\` documented here. The package's stylesheet needs Tailwind; pair the esm.sh route with the standalone \`css/tilli.css\`.
`;
}

export function esmImportMap(
  facts: Facts,
  subpaths = ["button", "dialog"],
): string {
  const deps = `?deps=react@${facts.esm.react},react-dom@${facts.esm.react},@base-ui/react@${facts.esm.baseUi}`;
  const imports: Record<string, string> = {
    react: `https://esm.sh/react@${facts.esm.react}`,
    "react/jsx-runtime": `https://esm.sh/react@${facts.esm.react}/jsx-runtime`,
    "react-dom": `https://esm.sh/react-dom@${facts.esm.react}?deps=react@${facts.esm.react}`,
    "react-dom/client": `https://esm.sh/react-dom@${facts.esm.react}/client?deps=react@${facts.esm.react}`,
  };
  for (const s of subpaths)
    imports[`@tilli.dev/ui-atoms/${s}`] =
      `https://esm.sh/@tilli.dev/ui-atoms@${facts.esm.version}/${s}${deps}`;
  return `<script type="importmap">
${JSON.stringify({ imports }, null, 2)}
</script>
<script type="module">
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { Button } from "@tilli.dev/ui-atoms/button";
  createRoot(document.getElementById("root")).render(h(Button, null, "Hello"));
</script>`;
}

// ---------------------------------------------------------------- cover

export function cover(): string {
  return `<!-- @dsCard height=288 -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${TITLE}</title>
<style>
  html, body { margin: 0; height: 100%; }
  body { background: var(--background); color: var(--foreground); font-family: var(--font-body); overflow: hidden; }
  .cover { position: relative; height: 288px; overflow: hidden; }
  .art { position: absolute; top: 0; left: 480px; width: 480px; height: 288px; overflow: hidden; }
  .art svg { display: block; width: 480px; height: 288px; }
  .brand { fill: var(--brand); }
  .illus { fill: var(--brand-illustration); }
  .ink { fill: var(--primary); }
  .deep { fill: var(--chart-3); }
  .cut { fill: var(--background); }
  .words { position: absolute; left: 32px; bottom: 32px; max-width: 440px; }
  .name { margin: 0; font-family: var(--font-header, var(--font-body)); font-size: 88px; line-height: 0.95; font-weight: 600; letter-spacing: -0.02em; }
  /* The wordmark's own tracking (assets/tilli-wordmark.svg); the rest of the title keeps the heading's. */
  .wordmark { letter-spacing: 0.025em; }
  .tag { margin: 8px 0 0 2px; font-size: 14px; line-height: 20px; color: var(--muted-foreground); }
</style>
</head>
<body>
<div class="cover">
<div class="art" aria-hidden="true">
<svg viewBox="0 0 480 288" width="480" height="288">
<!--
  blocks      brand 160x256 bled off the top (the action blue, largest) · brand-illustration 120x176 (the mark's cyan) · primary 168x120 bleeding off the right (the neutral ink) · chart-3 72x72 (tilli's deep blue)
  arrangement one tall brand slab with satellites, bottoms on one line 32px (space-8) above the edge, 16px (space-4) gutters
  pattern     quarter-circles, from the mark: its two blades end in round bases; each cut is a radius-xl (14px) multiple, background-coloured, never more than one per block
  scales      sides in 8px (space-2) multiples; gutters space-4; corners radius-lg 10px; cuts 56px = 4 x radius-xl
-->
<rect class="brand" x="16" y="-24" width="160" height="280" rx="10"/>
<rect class="illus" x="192" y="80" width="120" height="176" rx="10"/>
<rect class="ink" x="328" y="136" width="168" height="120" rx="10"/>
<rect class="deep" x="328" y="48" width="72" height="72" rx="10"/>
<path class="cut" d="M176 256 L176 200 A56 56 0 0 1 120 256 Z"/>
<path class="cut" d="M312 80 L256 80 A56 56 0 0 0 312 136 Z"/>
<path class="cut" d="M328 256 L384 256 A56 56 0 0 1 328 200 Z"/>
</svg>
</div>
<div class="words">
<h1 class="name"><span class="wordmark">tilli</span><br>ui-atoms</h1>
<p class="tag">React 19 + Tailwind CSS v4 components on Base UI.</p>
</div>
</div>
</body>
</html>
`;
}

// ---------------------------------------------------------------- assets

export function logosReadme(): string {
  const fill = (file: string) => /fill="(#[0-9A-Fa-f]{3,8})"/g;
  const inks = (file: string) =>
    [
      ...readFileSync(join(BRAND_ASSETS, file), "utf8").matchAll(fill(file)),
    ].map((m) => (m[1] as string).toLowerCase());
  return `# Logos

Copied from the repository's \`assets/\` folder.

- \`icon.svg\`: the tilli mark, two blades in ${[...new Set(inks("icon.svg"))].join(" and ")}. Full colour; use as is.
- \`tilli-wordmark.svg\`: the wordmark, ink ${[...new Set(inks("tilli-wordmark.svg"))].join(", ")}: for light grounds. Its letters are set in Sora SemiBold, embedded (SIL Open Font License 1.1, noted inside the file).
- \`tilli-wordmark-dark.svg\`: the same wordmark, ink ${[...new Set(inks("tilli-wordmark-dark.svg"))].join(", ")}: for dark grounds.
`;
}

/** Types as documentation: each component's emitted declarations, one after another. */
export function indexDts(model: Model): string {
  const out: string[] = [
    `/* ${GENERATED_NOTE} */`,
    `/* Types for window.${NAMESPACE}: the package's own declarations (packages/ui-atoms/dist), one module after another. Documentation, not a compilable file. */`,
    'import type * as React from "react";',
    "",
  ];
  for (const c of model.components) {
    let text = readFileSync(
      join(PKG_DIST, "components", c.dir, "index.d.ts"),
      "utf8",
    );
    text = text
      .replace(/^import [^;]*;\n/gm, "")
      .replace(/^\/\/# sourceMappingURL=.*$/gm, "")
      .replace(/^export \{[^}]*\};?\n?/gm, "")
      .replace(/^export type \{[^}]*\} from [^;]*;\n?/gm, "")
      .replace(/^export \* from [^;]*;\n?/gm, "");
    out.push(`// ---- ${c.subpath}`, text.trim(), "");
    const names = new Set([...c.decls.keys()]);
    const propsName = `${c.name}Props`;
    const main = c.decls.get(c.name);
    if (
      !(
        names.has(propsName) ||
        /interface \w*Props|type \w*Props/.test(`${propsName}`)
      ) &&
      main?.props &&
      !text.includes(`${propsName} `)
    )
      out.push(`export type ${propsName} = ${main.props.type};`, "");
  }
  out.push(
    `declare global { interface Window { ${NAMESPACE}: Record<string, unknown>; } }`,
    "",
  );
  return out.join("\n");
}

export function readBrandAsset(name: string): Buffer {
  return readFileSync(join(BRAND_ASSETS, name));
}

export { mdEscape };
