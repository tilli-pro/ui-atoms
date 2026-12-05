#!/usr/bin/env tsx
/**
 * `pnpm design-system`: generates `design-system/` from the repository's source.
 * `pnpm design-system --check`: fails when the committed copy differs from a fresh run.
 *
 * Reads packages/ui-atoms (src, and dist for the emitted .d.ts: run `pnpm build` first),
 * packages/themes, the Storybook stories and docs, and assets/. Writes:
 *   design-system/README.md, llms.txt, guidelines.md, tokens.md, tokens.json, NOTICES.txt
 *   design-system/components/<name>.md, recipes/<name>.html, css/<theme>.css
 *   design-system/project/**   the claude.ai Design System artifact, in that type's format
 *   packages/ui-atoms/skills/** the agent skill published inside the npm package (skill.ts)
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import {
  artifactTokens,
  brandBook,
  componentReadme,
  cover,
  indexDts,
  logosReadme,
  PREVIEW_CSS,
  previewHtml,
  previewStories,
  readBrandAsset,
  sectionContrast,
  sectionReact,
  sectionStatic,
  sectionTheming,
  THEME_IDS,
  TITLE,
} from "./artifact.js";
import {
  buildComponentBundle,
  buildPreviewStories,
  buildReactLibs,
  inlineSafe,
} from "./build.js";
import { artifactEntry, compileSheet, themeEntry } from "./css.js";
import { entryReadme, indexHtml, llmsTxt } from "./entry.js";
import { collectFonts, encodingFor } from "./fonts.js";
import { collect, type Model } from "./model.js";
import { NAMESPACE, OUT_DIR, PACKAGE_NAME, ROOT } from "./paths.js";
import {
  componentPage,
  type Facts,
  guidelinesPage,
  recipePage,
  tokensJson,
  tokensPage,
} from "./reference.js";
import { SKILLS_DIR, skillFiles } from "./skill.js";
import {
  contrastRows,
  partitionColorValues,
  readReadablePairs,
  THEMES,
  type ThemeName,
} from "./tokens.js";
import { sectionWordmark } from "./wordmark.js";

export type Output = Map<string, string>;

/** The esm.sh pins observed working against the published package (see the React section). */
const ESM = { version: "1.2.1", baseUi: "1.9.0", react: "19.3.1" };

function licenceText(dir: string): string | undefined {
  const file = readdirSync(dir).find((f) =>
    /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f),
  );
  return file ? readFileSync(join(dir, file), "utf8").trim() : undefined;
}

function notices(packages: Map<string, string>, fonts = false): string {
  const out = [
    "Licences and notices for the files in design-system/.",
    "",
    "The stylesheets (css/*.css, project/components/bundle.css) are compiled from @tilli.dev/ui-atoms",
    "and @tilli.dev/themes (MIT) with Tailwind CSS (MIT) and tw-animate-css (MIT). The bundle",
    "(project/components/bundle.js) and the React runtime (project/components/lib/*.js) contain the",
    `packages listed below. ${fonts ? "The font files (project/fonts/*.woff2) are Sora, DM Sans and DM Mono from the Fontsource packages listed below (SIL Open Font License 1.1). " : ""}Component code derived from coss ui and shadcn/ui is covered by the`,
    "notices in THIRD-PARTY-NOTICES.md, reproduced in full.",
    "",
    "=".repeat(78),
    `${PACKAGE_NAME} — LICENSE`,
    "=".repeat(78),
    readFileSync(join(ROOT, "LICENSE"), "utf8").trim(),
    "",
    "=".repeat(78),
    "THIRD-PARTY-NOTICES.md",
    "=".repeat(78),
    readFileSync(join(ROOT, "THIRD-PARTY-NOTICES.md"), "utf8").trim(),
    "",
  ];
  for (const [name, dir] of packages) {
    const text = licenceText(dir);
    out.push(
      "=".repeat(78),
      name,
      "=".repeat(78),
      text ?? "(no licence file in the package; see its package.json)",
      "",
    );
  }
  return `${out.join("\n")}\n`;
}

function countUse(
  model: Model,
  re: RegExp,
  normalize: (key: string) => string = (k) => k,
): string {
  const counts = new Map<string, Set<string>>();
  for (const c of model.components) {
    const text = c.source.files
      .map((f) =>
        readFileSync(
          join(ROOT, "packages/ui-atoms/src/components", c.dir, f),
          "utf8",
        ),
      )
      .join("\n");
    for (const m of text.matchAll(re)) {
      const key = normalize(m[1] as string);
      if (!key) continue;
      const set = counts.get(key) ?? new Set<string>();
      set.add(c.dir);
      counts.set(key, set);
    }
  }
  return [...counts]
    .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([k, v]) => `\`${k}\` (${v.size} components)`)
    .join(", ");
}

export interface Options {
  /**
   * Carry the site's font files in project/fonts/ and declare them in tokens.css. Off for
   * the committed copy: the repository holds no font files (scripts/content-scan.ts), so
   * that copy names the families and loads them from Google Fonts. On for a publish.
   */
  fonts?: boolean;
}

/** `design-system/` alone; see `generateAll` for the skill written beside it. */
export async function generate(
  log: (s: string) => void = () => undefined,
  now = new Date(),
  options: Options = {},
): Promise<Output> {
  return (await generateAll(log, now, options)).output;
}

/** Both trees from one model: `output` for OUT_DIR, `skills` for SKILLS_DIR. */
export async function generateAll(
  log: (s: string) => void = () => undefined,
  now = new Date(),
  options: Options = {},
): Promise<{ output: Output; skills: Output }> {
  const out: Output = new Map();
  const model = await collect(log);

  log("css: compiling the four themes and the artifact sheet");
  const css = {} as Facts["css"];
  for (const theme of THEMES) {
    const { css: text } = await compileSheet(themeEntry(theme));
    const body = `/*! ${PACKAGE_NAME} ${model.version}, ${theme} theme (MIT; notices: NOTICES.txt). Generated by pnpm design-system. */\n${text}`;
    out.set(`css/${theme}.css`, body);
    css[theme] = { path: `css/${theme}.css`, bytes: Buffer.byteLength(body) };
  }
  // The site's faces as files: tokens.css declares them, so bundle.css imports nothing.
  const fontSet = options.fonts
    ? collectFonts(model.fonts.map((f) => f.stack))
    : { faces: [], packages: new Map<string, string>() };
  const fontsImport =
    !options.fonts && model.fontsLink
      ? `@import url("${model.fontsLink}");\n`
      : "";
  for (const face of fontSet.faces)
    out.set(`project/${face.file}`, face.bytes.toString("latin1"));
  const artifactCss = await compileSheet(artifactEntry(THEME_IDS));
  const fontVars = model.fonts.length
    ? `:root{${model.fonts.map((f) => `--font-${f.name}:${f.stack}`).join(";")}}\n`
    : "";
  out.set(
    "project/components/bundle.css",
    `${fontsImport}/*! ${PACKAGE_NAME} ${model.version} with the tilli, neutral, nudge and beacon themes on data-theme="<theme>-<light|dark>" (MIT; notices: NOTICES.txt). Generated by pnpm design-system. */\n${artifactCss.css}\n${fontVars}${PREVIEW_CSS.trim()}\n`,
  );

  log("bundle: components, React runtime, previews");
  const exportsByModule = model.components.map((c) => ({
    path: join(ROOT, "packages/ui-atoms/src/components", c.dir, "index.tsx"),
    names: c.exports.map((e) => e.name),
  }));
  exportsByModule.push({
    path: join(ROOT, "packages/ui-atoms/src/utils.ts"),
    names: ["cn"],
  });
  const themeExports = [
    "applyThemeSeeds",
    "applyThemeTokens",
    "createThemeStore",
    "defaultThemeStore",
    "defineThemeConfig",
    "getThemeScript",
    "isContrastPreference",
    "isThemePreference",
    "THEME_TOKENS",
    "ThemeProvider",
    "tokenToCssVariable",
    "useCustomTheme",
    "useTheme",
  ];
  exportsByModule.push({
    path: join(ROOT, "packages/ui-atoms/src/theme/index.ts"),
    names: themeExports,
  });
  const header = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: NAMESPACE, components: model.components.map((c) => ({ name: c.name })) })} */`;
  const banner = `${header}\n/*! ${PACKAGE_NAME} ${model.version} as one classic script: window.${NAMESPACE} (every component part, cn, the theme runtime, and Base UI as BaseUI). Reads React from window.React / window.ReactDOM. MIT; this file also contains third-party code, see NOTICES.txt. Generated by pnpm design-system. */`;
  const bundle = await buildComponentBundle(exportsByModule, banner);
  const bundleCode = inlineSafe(bundle.code, "bundle.js");
  out.set("project/components/bundle.js", bundleCode);
  const libs = await buildReactLibs();
  const reactVersion =
    [...libs.packages.keys()]
      .find((k) => k.startsWith("react@"))
      ?.split("@")[1] ?? "?";
  out.set(
    "project/components/lib/react.js",
    inlineSafe(
      `/*! React ${reactVersion} (MIT), production build as a classic script assigning window.React. */\n${libs.react}`,
      "react.js",
    ),
  );
  out.set(
    "project/components/lib/react-dom.js",
    inlineSafe(
      `/*! ReactDOM ${reactVersion} (MIT), react-dom + react-dom/client as a classic script assigning window.ReactDOM. */\n${libs.reactDom}`,
      "react-dom.js",
    ),
  );
  const allPackages = new Map(
    [...bundle.packages, ...libs.packages, ...fontSet.packages].sort(
      ([a], [b]) => a.localeCompare(b),
    ),
  );
  const noticesText = notices(allPackages, fontSet.faces.length > 0);
  out.set("NOTICES.txt", noticesText);
  out.set("project/components/NOTICES.txt", noticesText);

  const pairs = readReadablePairs();
  const rejected = partitionColorValues(
    model.tables.seeded,
    "theme-seeded, core.css",
  ).rejected;
  const gaps: string[] = [
    "Voice, tone and casing: the repository documents no content rules.",
    "Fonts: the package ships no font files and names no families; the families above are the public site's (apps/pages), loaded from Google Fonts.",
    "Type scale, spacing and shadows: the package defines none of its own; it uses Tailwind's defaults.",
    "High contrast in the artifact: the format allows eight themes, which the four themes in light and dark fill; high contrast is documented and works through data-contrast, but has no theme of its own there.",
    "Seeded themes (theme-seeded): computed in the browser with color-mix() and var(), so they have no literal token values.",
  ];
  const silent = model.components.filter(
    (c) =>
      !c.storyFiles.some(
        (f) =>
          f.description ||
          f.notes.length ||
          f.stories.some((s) => s.description),
      ),
  );
  if (silent.length)
    gaps.push(
      `Usage guidance: the stories of ${silent.length} components carry no description or notes (${silent.map((c) => c.name).join(", ")}); their pages list parts, props, variants and examples only.`,
    );
  const failed = model.components.flatMap((c) =>
    c.renders.filter((r) => r.error).map((r) => `${c.name}/${r.name}`),
  );
  if (failed.length)
    gaps.push(
      `Static markup: these stories did not render outside a browser: ${failed.join(", ")}.`,
    );
  if (model.components.some((c) => c.dir === "tabs"))
    gaps.push(
      "Tabs in static HTML: the active tab's pill or underline is Base UI's indicator, which renders only once a browser has measured the tab; static markup marks the active tab by data-active (its text colour) alone.",
    );
  const noPopup = model.components.filter(
    (c) => c.popup && !c.renders.some((r) => r.popup),
  );
  if (noPopup.length)
    gaps.push(
      `Open-state markup: no popup was captured for ${noPopup.map((c) => c.name).join(", ")}; their static recipes show the closed trigger only.`,
    );
  const facts: Facts = {
    css,
    bundle: {
      path: "project/components/bundle.js",
      bytes: Buffer.byteLength(bundleCode),
      react: "project/components/lib/react.js",
      reactDom: "project/components/lib/react-dom.js",
      reactVersion,
    },
    contrast: contrastRows(model.tables, pairs),
    rejected,
    gaps,
    esm: ESM,
    typeUse: countUse(model, /\b(text-(?:xs|sm|base|lg|xl|2xl|3xl))\b/g),
    stateUse: countUse(
      model,
      /\b(data-(?:\[[a-z-]+(?:=[^\]]+)?\]|[a-z-]+)):/g,
      // data-slot is structure (in-data-[slot=…]), not state
      (k) => {
        const key = k.replace(/^data-\[([a-z-]+).*\]$/, "data-$1");
        return key === "data-slot" ? "" : key;
      },
    ),
  };

  log("reference pages");
  for (const c of model.components) {
    out.set(`components/${c.dir}.md`, componentPage(c, facts));
    out.set(`recipes/${c.dir}.html`, recipePage(c));
  }
  out.set("tokens.md", tokensPage(model, facts));
  out.set("tokens.json", tokensJson(model, facts));
  out.set("guidelines.md", guidelinesPage(model));

  log("artifact tree");
  const tokens = artifactTokens(model, facts, fontSet.faces);
  out.set("project/tokens.json", `${JSON.stringify(tokens.json, null, 2)}\n`);
  out.set("project/tokens.css", tokens.css);
  out.set(
    "project/README.md",
    brandBook(model, facts, fontSet.faces.length > 0),
  );
  out.set("project/1-theming.md", sectionTheming());
  out.set(
    "project/2-high-contrast-and-accessibility.md",
    sectionContrast(model, facts),
  );
  out.set("project/3-static-html.md", sectionStatic(facts));
  out.set("project/4-react.md", sectionReact(facts));
  out.set("project/5-mark-and-wordmark.md", sectionWordmark());
  out.set("project/components/index.d.ts", indexDts(model));
  for (const c of model.components) {
    out.set(`project/components/${c.name}/README.md`, componentReadme(c));
    const chosen = previewStories(c);
    const files: Record<string, string> = {};
    for (const s of chosen)
      files[s.file] = join(
        ROOT,
        "apps/storybook/src/stories",
        `${s.file}.stories.tsx`,
      );
    const compiled = chosen.length
      ? inlineSafe(await buildPreviewStories(files), `${c.name} preview`)
      : "window.__dsStories = {};";
    // A starting size for the card (people resize it): label rows plus block-ish elements
    // in the stories' static markup, calibrated against Chromium; popups centre in the frame.
    const blocks = chosen.reduce(
      (n, s) =>
        n +
        (c.renders
          .find((r) => r.name === s.name)
          ?.html.match(
            /<(div|p|li|tr|button|label|h\d|section|input|textarea)\b/g,
          )?.length ?? 0),
      0,
    );
    const height = Math.max(
      c.popup ? 480 : 120,
      Math.min(1400, 32 + chosen.length * 48 + blocks * 7),
    );
    out.set(
      `project/components/${c.name}/preview.html`,
      previewHtml(c, compiled, height),
    );
  }
  out.set("project/components/Cover/preview.html", cover());
  for (const asset of model.brandAssets)
    out.set(
      `project/assets/Logos/${asset}`,
      readBrandAsset(asset).toString("utf8"),
    );
  out.set("project/assets/Logos/README.md", logosReadme());

  // The index goes last: its lastChange stamp only moves when the content does.
  const hash = createHash("sha256");
  for (const [path, content] of [...out].sort(([a], [b]) => a.localeCompare(b)))
    hash.update(path).update("\0").update(content).update("\0");
  const contentHash = hash.digest("hex").slice(0, 16);
  const indexPath = join(ROOT, OUT_DIR, "project", "design-system.json");
  let previous: any;
  if (existsSync(indexPath)) {
    try {
      previous = JSON.parse(readFileSync(indexPath, "utf8"));
    } catch {
      previous = undefined;
    }
  }
  const stamp = now.toISOString().replace(/\.\d{3}Z$/, "Z");
  const unchanged = previous?.lastChange?.contentHash === contentHash;
  const index = {
    v: 3,
    layout: "files",
    createdOnFiles: { v: 1, at: previous?.createdOnFiles?.at ?? stamp },
    title: TITLE,
    namespace: NAMESPACE,
    editing: "code",
    libraries: [
      {
        name: "react",
        version: reactVersion,
        global: "React",
        file: "components/lib/react.js",
      },
      {
        name: "react-dom",
        version: reactVersion,
        global: "ReactDOM",
        file: "components/lib/react-dom.js",
      },
    ],
    sections: {},
    groups: ["Logos"],
    assetGroups: {
      // The SVGs are files under assets/Logos/; `order` names upload records, which
      // only exist once the publisher uploads them (see the React section of the report).
      Logos: { name: "Logos", tile: "l", order: [], files: {} },
    },
    blobs: {},
    docs: { readme: "project/README.md", sections: [] },
    lastChange: {
      by: "tilli-pro/ui-atoms",
      at: unchanged ? previous.lastChange.at : stamp,
      via: "pnpm design-system · GitHub tilli-pro/ui-atoms",
      note: `Generated from ${PACKAGE_NAME} ${model.version} and @tilli.dev/themes ${model.themesVersion}.`,
      contentHash,
    },
  };
  out.set("project/design-system.json", `${JSON.stringify(index, null, 2)}\n`);

  // Entry points last, so they can list every file.
  const listed = [...out.keys(), "README.md", "llms.txt", "index.html"].sort();
  out.set("README.md", entryReadme(model, facts, listed));
  out.set("llms.txt", llmsTxt(model, listed));
  out.set("index.html", indexHtml(model, listed));
  log("package skill");
  return {
    output: new Map([...out].sort(([a], [b]) => a.localeCompare(b))),
    skills: skillFiles(model, facts),
  };
}

function listDisk(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory()
      ? listDisk(full, base)
      : [relative(base, full).split("\\").join("/")];
  });
}

/** Paths that differ between `output` and what is on disk under `dir`. */
export function diff(
  output: Output,
  dir: string,
): { changed: string[]; missing: string[]; extra: string[] } {
  const onDisk = new Set(listDisk(dir));
  const changed: string[] = [];
  const missing: string[] = [];
  for (const [path, content] of output) {
    if (!onDisk.has(path)) missing.push(path);
    else if (readFileSync(join(dir, path), encodingFor(path)) !== content)
      changed.push(path);
    onDisk.delete(path);
  }
  return { changed, missing, extra: [...onDisk].sort() };
}

export function write(output: Output, dir: string): void {
  const { extra } = diff(output, dir);
  for (const path of extra) rmSync(join(dir, path));
  for (const [path, content] of output) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    const target = join(dir, path);
    const encoding = encodingFor(path);
    if (!existsSync(target) || readFileSync(target, encoding) !== content)
      writeFileSync(target, content, encoding);
  }
}

async function main(): Promise<number> {
  const check = process.argv.includes("--check");
  const dir = join(ROOT, OUT_DIR);
  const log = (s: string) => console.log(`design-system: ${s}`);
  // `--publish <dir>`: the artifact tree with the font files, written outside the repository.
  const publishAt = process.argv.indexOf("--publish");
  if (publishAt !== -1) {
    const target = process.argv[publishAt + 1];
    if (!target || resolve(target).startsWith(`${ROOT}/`)) {
      console.error(
        "design-system: --publish needs a directory outside the repository (it holds font files)",
      );
      return 1;
    }
    const full = await generate(log, new Date(), { fonts: true });
    const project: Output = new Map(
      [...full].filter(([p]) => p.startsWith("project/")),
    );
    write(project, resolve(target));
    console.log(
      `design-system: wrote ${project.size} files for publishing to ${resolve(target)}`,
    );
    return 0;
  }
  const { output, skills } = await generateAll(log);
  const skillsDir = join(ROOT, SKILLS_DIR);
  if (check) {
    const trees = [
      { at: OUT_DIR, result: diff(output, dir) },
      { at: SKILLS_DIR, result: diff(skills, skillsDir) },
    ];
    const stale = trees.filter(
      ({ result }) =>
        result.changed.length + result.missing.length + result.extra.length,
    );
    if (stale.length === 0) {
      console.log(
        `design-system: up to date (${output.size} files, ${skills.size} in ${SKILLS_DIR}/)`,
      );
      return 0;
    }
    for (const { at, result } of stale) {
      for (const p of result.changed) console.error(`  changed: ${at}/${p}`);
      for (const p of result.missing) console.error(`  missing: ${at}/${p}`);
      for (const p of result.extra) console.error(`  stale:   ${at}/${p}`);
    }
    console.error(
      `design-system: the committed ${stale.map((t) => `${t.at}/`).join(" and ")} is stale — run \`pnpm design-system\``,
    );
    return 1;
  }
  write(output, dir);
  write(skills, skillsDir);
  const project = [...output].filter(([p]) => p.startsWith("project/"));
  const bytes = project.reduce((n, [, c]) => n + Buffer.byteLength(c), 0);
  console.log(
    `design-system: wrote ${output.size} files (${project.length} in project/, ${(bytes / 1024 / 1024).toFixed(2)} MB) and ${skills.size} in ${SKILLS_DIR}/`,
  );
  return 0;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
)
  main().then(
    (code) => process.exit(code),
    (error) => {
      console.error(error);
      process.exit(1);
    },
  );

export type { ThemeName };
