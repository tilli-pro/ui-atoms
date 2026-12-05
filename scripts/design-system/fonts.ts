/**
 * The font files the artifact carries in `project/fonts/`.
 *
 * The package ships no fonts: a consumer sets `--font-header`, `--font-body` and
 * `--font-mono`. The public site (apps/pages) sets them to Sora, DM Sans and DM Mono from
 * Google Fonts. The artifact's previews cannot rely on that link, so the same faces come
 * from the Fontsource packages (SIL OFL 1.1) as files, for the weights and styles the
 * site's link asks for, in the latin and latin-ext subsets.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./paths.js";

interface Source {
  /** The npm package the files and the licence are read from. */
  package: string;
  /** `<file stem>` is completed as `<stem with {subset}>.woff2`. */
  faces: { stem: string; weight: string; style: "normal" | "italic" }[];
}

const SOURCES: Record<string, Source> = {
  Sora: {
    package: "@fontsource-variable/sora",
    faces: [
      { stem: "sora-{subset}-wght-normal", weight: "100 800", style: "normal" },
    ],
  },
  "DM Sans": {
    package: "@fontsource-variable/dm-sans",
    // The `opsz` files carry both axes: optical size 9–40 and weight 100–1000.
    faces: [
      {
        stem: "dm-sans-{subset}-opsz-normal",
        weight: "100 1000",
        style: "normal",
      },
      {
        stem: "dm-sans-{subset}-opsz-italic",
        weight: "100 1000",
        style: "italic",
      },
    ],
  },
  "DM Mono": {
    package: "@fontsource/dm-mono",
    faces: [
      { stem: "dm-mono-{subset}-400-normal", weight: "400", style: "normal" },
      { stem: "dm-mono-{subset}-400-italic", weight: "400", style: "italic" },
      { stem: "dm-mono-{subset}-500-normal", weight: "500", style: "normal" },
    ],
  },
};

const SUBSETS = ["latin", "latin-ext"] as const;

export interface FontFace {
  family: string;
  /** Path under `project/`. */
  file: string;
  weight: string;
  style: "normal" | "italic";
  unicodeRange: string;
  bytes: Buffer;
}

export interface FontSet {
  faces: FontFace[];
  /** Package name → its directory, for NOTICES.txt. */
  packages: Map<string, string>;
}

/** The first family of a CSS stack, unquoted. */
export function firstFamily(stack: string): string {
  return (stack.split(",")[0] ?? "").trim().replace(/^["']|["']$/g, "");
}

/** Font files for each stack whose first family has a known source; others get none. */
export function collectFonts(stacks: string[]): FontSet {
  const faces: FontFace[] = [];
  const packages = new Map<string, string>();
  const seen = new Set<string>();
  for (const stack of stacks) {
    const family = firstFamily(stack);
    const source = SOURCES[family];
    if (!source || seen.has(family)) continue;
    seen.add(family);
    const dir = join(ROOT, "node_modules", source.package);
    packages.set(source.package, dir);
    const ranges = JSON.parse(
      readFileSync(join(dir, "unicode.json"), "utf8"),
    ) as Record<string, string>;
    for (const face of source.faces)
      for (const subset of SUBSETS) {
        const name = `${face.stem.replace("{subset}", subset)}.woff2`;
        faces.push({
          family,
          file: `fonts/${name}`,
          weight: face.weight,
          style: face.style,
          unicodeRange: (ranges[subset] as string).split(",").join(", "),
          bytes: readFileSync(join(dir, "files", name)),
        });
      }
  }
  return { faces, packages };
}

/** `type.fonts[]` in tokens.json. */
export function fontRecords(faces: FontFace[]) {
  return faces.map((f) => ({
    family: f.family,
    file: f.file,
    weight: f.weight,
    style: f.style,
    unicodeRange: f.unicodeRange,
  }));
}

/** The `@font-face` rules of tokens.css; urls are relative to that file. */
export function fontFaceCss(faces: FontFace[]): string[] {
  return faces.map(
    (f) =>
      `@font-face { font-family: "${f.family}"; src: url("${f.file}") format("woff2"); font-weight: ${f.weight}; font-style: ${f.style}; font-display: swap; unicode-range: ${f.unicodeRange}; }`,
  );
}

/** Binary files travel through the string-keyed output as latin1 (one char per byte). */
export const isBinaryPath = (path: string): boolean => /\.woff2$/.test(path);
export const encodingFor = (path: string): "latin1" | "utf8" =>
  isBinaryPath(path) ? "latin1" : "utf8";
