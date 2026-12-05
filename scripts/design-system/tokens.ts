/**
 * Token extraction: the theme token sets from `packages/ui-atoms/src/styles/core.css` and
 * `packages/themes/src/<theme>/tokens.css`, the radius, and the Tailwind theme values the
 * components are built on. Everything here is read from those files; nothing is typed in.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  colorValueProblem,
  contrast,
  type Oklch,
  parseOklch,
  toHex,
} from "./color.js";
import { PKG, PKG_SRC, THEMES_PKG } from "./paths.js";

export const THEMES = ["tilli", "neutral", "nudge", "beacon"] as const;
export type ThemeName = (typeof THEMES)[number];
export const MODES = ["light", "dark"] as const;
export type Mode = (typeof MODES)[number];

/** `@utility <name> { <declarations> }` blocks, with their custom properties in order. */
export function parseUtilities(css: string): Map<string, [string, string][]> {
  const out = new Map<string, [string, string][]>();
  const re = /@utility\s+([\w-]+)\s*\{/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    let depth = 1;
    let i = re.lastIndex;
    for (; i < css.length && depth > 0; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") depth--;
    }
    const body = css
      .slice(re.lastIndex, i - 1)
      .replace(/\/\*[\s\S]*?\*\//g, "");
    const decls: [string, string][] = [];
    for (const raw of splitDeclarations(body)) {
      const colon = raw.indexOf(":");
      if (colon === -1) continue;
      const name = raw.slice(0, colon).trim();
      if (!name.startsWith("--")) continue;
      decls.push([
        name.slice(2),
        raw
          .slice(colon + 1)
          .replace(/\s+/g, " ")
          .trim(),
      ]);
    }
    out.set(m[1] as string, decls);
  }
  return out;
}

/** Splits on `;` outside parentheses. */
function splitDeclarations(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === ";" && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

export interface TokenSource {
  /** repo-relative file */
  file: string;
  utility: string;
}

export interface ThemeTables {
  /** theme → mode → token → value, for the base sets */
  base: Record<ThemeName, Record<Mode, Record<string, string>>>;
  /** theme → mode → the tokens high contrast overrides */
  contrast: Record<ThemeName, Record<Mode, Record<string, string>>>;
  /** every colour token name, in source order (neutral first, then theme additions) */
  names: string[];
  sources: Record<ThemeName, string>;
  /** `theme-seeded`'s declarations: computed values the artifact format cannot hold */
  seeded: [string, string][];
  /** `--radius` from `:root` in core.css */
  radius: string;
  /** `@theme inline` radius steps, as written */
  radiusSteps: [string, string][];
}

const CORE_CSS = join(PKG_SRC, "styles", "core.css");

export function readThemeTables(): ThemeTables {
  const core = readFileSync(CORE_CSS, "utf8");
  const coreSets = parseUtilities(core);
  const files: Record<ThemeName, string> = {
    neutral: CORE_CSS,
    tilli: join(THEMES_PKG, "src", "tilli", "tokens.css"),
    nudge: join(THEMES_PKG, "src", "nudge", "tokens.css"),
    beacon: join(THEMES_PKG, "src", "beacon", "tokens.css"),
  };
  const base = {} as ThemeTables["base"];
  const contrastSets = {} as ThemeTables["contrast"];
  const names: string[] = [];
  for (const theme of [...THEMES].sort((a, b) =>
    a === "neutral" ? -1 : b === "neutral" ? 1 : 0,
  )) {
    const sets =
      theme === "neutral"
        ? coreSets
        : parseUtilities(readFileSync(files[theme], "utf8"));
    base[theme] = { light: {}, dark: {} };
    contrastSets[theme] = { light: {}, dark: {} };
    for (const mode of MODES) {
      const set = sets.get(`theme-${theme}-${mode}`);
      const hc = sets.get(`theme-${theme}-contrast-${mode}`);
      if (!set)
        throw new Error(`theme-${theme}-${mode} not found in ${files[theme]}`);
      if (!hc)
        throw new Error(
          `theme-${theme}-contrast-${mode} not found in ${files[theme]}`,
        );
      for (const [name, value] of set) {
        base[theme][mode][name] = value;
        if (!names.includes(name)) names.push(name);
      }
      for (const [name, value] of hc) contrastSets[theme][mode][name] = value;
    }
  }
  const radius = /:root\s*\{[^}]*--radius:\s*([^;]+);/.exec(core)?.[1]?.trim();
  if (!radius) throw new Error("--radius not found on :root in core.css");
  const radiusSteps = [
    ...core.matchAll(/--radius-(sm|md|lg|xl):\s*([^;]+);/g),
  ].map((m) => [`radius-${m[1]}`, (m[2] as string).trim()] as [string, string]);
  const sources = {} as Record<ThemeName, string>;
  for (const theme of THEMES) sources[theme] = files[theme];
  return {
    base,
    contrast: contrastSets,
    names,
    sources,
    seeded: coreSets.get("theme-seeded") ?? [],
    radius,
    radiusSteps,
  };
}

/** The value a token shows in a theme, mode and contrast. */
export function tokenValue(
  tables: ThemeTables,
  theme: ThemeName,
  mode: Mode,
  token: string,
  high = false,
): string | undefined {
  if (high && tables.contrast[theme][mode][token] !== undefined)
    return tables.contrast[theme][mode][token];
  return tables.base[theme][mode][token];
}

/** `calc(var(--radius) - 4px)` with `--radius: 0.625rem` → `6px` (16px root). */
export function resolveRadius(
  expr: string,
  radius: string,
): string | undefined {
  const rem = /^([\d.]+)rem$/.exec(radius);
  if (!rem) return;
  const px = Number(rem[1]) * 16;
  if (expr.trim() === "var(--radius)") return `${px}px`;
  const m = /^calc\(var\(--radius\)\s*([+-])\s*([\d.]+)px\)$/.exec(expr.trim());
  if (!m) return;
  const value = m[1] === "+" ? px + Number(m[2]) : px - Number(m[2]);
  return `${value}px`;
}

/** Tailwind's own theme (the base the package's `@theme inline` extends). */
export function readTailwindTheme(): Map<string, string> {
  const pkgDir = join(PKG, "node_modules", "tailwindcss");
  const css = readFileSync(join(pkgDir, "theme.css"), "utf8");
  const out = new Map<string, string>();
  for (const m of css.matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm))
    out.set(m[1] as string, (m[2] as string).replace(/\s+/g, " ").trim());
  return out;
}

export interface ReadablePair {
  text: string;
  surface: string;
}

/**
 * The text-on-surface pairs `packages/themes/__tests__/themes.test.ts` holds every theme
 * to (4.5:1), read from that test so this list cannot drift from it.
 */
export function readReadablePairs(): ReadablePair[] {
  const test = readFileSync(
    join(THEMES_PKG, "__tests__", "themes.test.ts"),
    "utf8",
  );
  const start = test.indexOf("async function expectReadable");
  const body = test.slice(start, test.indexOf("\n}\n", start));
  return [...body.matchAll(/\["--([\w-]+)",\s*"--([\w-]+)"\]/g)].map((m) => ({
    text: m[1] as string,
    surface: m[2] as string,
  }));
}

export interface ContrastRow {
  theme: ThemeName;
  mode: Mode;
  high: boolean;
  text: string;
  surface: string;
  ratio: number;
}

export function contrastRows(
  tables: ThemeTables,
  pairs: ReadablePair[],
): ContrastRow[] {
  const rows: ContrastRow[] = [];
  for (const theme of THEMES)
    for (const mode of MODES)
      for (const high of [false, true])
        for (const { text, surface } of pairs) {
          const a = parseOklch(
            tokenValue(tables, theme, mode, text, high) ?? "",
          );
          const b = parseOklch(
            tokenValue(tables, theme, mode, surface, high) ?? "",
          );
          if (!(a && b)) continue;
          rows.push({
            theme,
            mode,
            high,
            text,
            surface,
            ratio: round2(contrast(a, b)),
          });
        }
  return rows;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function hexOf(value: string): string | undefined {
  const parsed = parseOklch(value);
  return parsed ? toHex(parsed) : undefined;
}

export function ratioOf(a: string, b: string): number | undefined {
  const pa = parseOklch(a);
  const pb = parseOklch(b);
  return pa && pb ? round2(contrast(pa, pb)) : undefined;
}

export const WHITE: Oklch = { l: 1, c: 0, h: 0 };

export interface Rejected {
  name: string;
  value: string;
  reason: string;
  where: string;
}

/**
 * Splits declared values into what the artifact's `tokens.json` can hold as colours and
 * what it cannot (`var()`, `color-mix()`, `calc()`, named colours).
 */
export function partitionColorValues(
  entries: [string, string][],
  where: string,
): { accepted: [string, string][]; rejected: Rejected[] } {
  const accepted: [string, string][] = [];
  const rejected: Rejected[] = [];
  for (const [name, value] of entries) {
    const problem = colorValueProblem(value);
    if (problem) rejected.push({ name, value, reason: problem, where });
    else accepted.push([name, value]);
  }
  return { accepted, rejected };
}
