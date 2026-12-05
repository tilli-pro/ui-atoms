/**
 * Compiles the package's stylesheets with Tailwind, the way a consumer's build would, with
 * every class the components and the stories use: the standalone sheets (one per theme,
 * each the theme's real entry file) and the artifact's `bundle.css`.
 */
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { PKG_SRC, ROOT, STORIES, THEMES_PKG } from "./paths.js";
import type { ThemeName } from "./tokens.js";

const posix = (p: string) => p.split("\\").join("/");
const fromRoot = (p: string) => posix(relative(ROOT, p));

/** `@source` lines every compile shares: the component sources and the stories. */
const SOURCES = [
  `@source "./${fromRoot(PKG_SRC)}";`,
  `@source "./${fromRoot(STORIES)}";`,
];

/** The theme's own entry file, with its package import pointed at the working-tree source. */
export function themeEntry(theme: ThemeName): string {
  if (theme === "neutral")
    return readFileSync(join(PKG_SRC, "styles.css"), "utf8").replace(
      '@import "./styles/core.css";',
      `@import "./${fromRoot(join(PKG_SRC, "styles", "core.css"))}";`,
    );
  return readFileSync(join(THEMES_PKG, "src", `${theme}.css`), "utf8")
    .replace(
      '@import "@tilli.dev/ui-atoms/styles/core.css";',
      `@import "./${fromRoot(join(PKG_SRC, "styles", "core.css"))}";`,
    )
    .replace(
      `@import "./${theme}/tokens.css";`,
      `@import "./${fromRoot(join(THEMES_PKG, "src", theme, "tokens.css"))}";`,
    );
}

export async function compileSheet(
  entry: string,
): Promise<{ css: string; candidates: string[] }> {
  const input = [entry, ...SOURCES].join("\n");
  const compiler = await compile(input, {
    base: ROOT,
    onDependency: () => undefined,
  });
  const scanner = new Scanner({
    sources: compiler.sources.map((s) => ({
      base: s.base,
      pattern: s.pattern,
      negated: s.negated,
    })),
  });
  const candidates = scanner.scan().sort();
  const built = compiler.build(candidates);
  const css = optimize(built, { minify: true }).code;
  if (css.includes(ROOT))
    throw new Error("compiled CSS contains an absolute path");
  return { css, candidates };
}

/** The artifact frame sets `data-theme="<theme>-<mode>"` on `<html>`; this wiring maps each
 *  id to the theme's token sets, keeps the package's own `light`/`dark` values working with
 *  the tilli theme as the default, and extends `dark:` to every `-dark` id. */
export function artifactEntry(
  themeIds: { id: string; theme: ThemeName; mode: "light" | "dark" }[],
): string {
  const core = `@import "./${fromRoot(join(PKG_SRC, "styles", "core.css"))}";`;
  const tokenImports = (["tilli", "nudge", "beacon"] as const).map(
    (t) => `@import "./${fromRoot(join(THEMES_PKG, "src", t, "tokens.css"))}";`,
  );
  const lines = [core, ...tokenImports];
  lines.push(`
@custom-variant dark {
  &:where([data-theme="dark"], [data-theme="dark"] *, [data-theme="system-dark"], [data-theme="system-dark"] *, [data-theme$="-dark"], [data-theme$="-dark"] *) {
    @slot;
  }
  @media (prefers-color-scheme: dark) {
    &:where([data-theme="system"], [data-theme="system"] *) {
      @slot;
    }
  }
}`);
  lines.push(
    `:root, [data-theme="light"], [data-theme="system-light"] { @apply theme-tilli-light theme-mode-light; }`,
  );
  lines.push(
    `[data-theme="dark"], [data-theme="system-dark"] { @apply theme-tilli-dark theme-mode-dark; }`,
  );
  for (const t of themeIds)
    lines.push(
      `[data-theme="${t.id}"] { @apply theme-${t.theme}-${t.mode} theme-mode-${t.mode}; }`,
    );
  // High contrast inside a theme id: on the themed element or anywhere inside it.
  for (const t of themeIds)
    lines.push(
      `[data-theme="${t.id}"]:is([data-contrast="high"], [data-contrast="system-high"]), [data-theme="${t.id}"] :is([data-contrast="high"], [data-contrast="system-high"]) { @apply theme-${t.theme}-contrast-${t.mode}; }`,
    );
  lines.push(
    `:is([data-theme="light"], [data-theme="system-light"]):is([data-contrast="high"], [data-contrast="system-high"]), :is([data-theme="light"], [data-theme="system-light"]) :is([data-contrast="high"], [data-contrast="system-high"]) { @apply theme-tilli-contrast-light; }`,
  );
  lines.push(
    `:is([data-theme="dark"], [data-theme="system-dark"]):is([data-contrast="high"], [data-contrast="system-high"]), :is([data-theme="dark"], [data-theme="system-dark"]) :is([data-contrast="high"], [data-contrast="system-high"]) { @apply theme-tilli-contrast-dark; }`,
  );
  return lines.join("\n");
}
