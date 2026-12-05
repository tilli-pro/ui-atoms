/** Facts read from a component's source file and the package README. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { COMPONENTS_SRC, PKG } from "./paths.js";

export interface SourceInfo {
  dir: string;
  /** every file of the component, relative to its directory */
  files: string[];
  /** `data-slot` values written in the source */
  dataSlots: string[];
  /** Base UI modules imported (behaviour), excluding the `useRender`/`mergeProps` helpers */
  baseUi: string[];
  /** third-party runtime imports other than React, Base UI and the package's own deps */
  peers: string[];
  /** the maintainers' header comment: provenance and divergences, verbatim */
  header?: string;
  /** whether the component keeps React state or effects of its own */
  stateful: boolean;
}

const OWN_DEPS = new Set([
  "react",
  "react-dom",
  "cva",
  "clsx",
  "tailwind-merge",
  "lucide-react",
]);

export function listComponents(): string[] {
  return readdirSync(COMPONENTS_SRC, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

function walk(dir: string, base = ""): string[] {
  return readdirSync(join(dir, base), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? walk(dir, join(base, d.name))
      : /\.(tsx?|css)$/.test(d.name)
        ? [join(base, d.name).split("\\").join("/")]
        : [],
  );
}

/** The comment block(s) between the imports and the first declaration of `index.tsx`. */
function headerComment(text: string): string | undefined {
  const lines = text.split("\n");
  let i = 0;
  let sawImport = false;
  for (; i < lines.length; i++) {
    const line = lines[i]?.trim() ?? "";
    if (
      line.startsWith("import ") ||
      line.startsWith('"use client"') ||
      line === ""
    ) {
      if (line.startsWith("import ")) sawImport = true;
      // multi-line import
      if (
        line.startsWith("import ") &&
        !line.includes(" from ") &&
        !line.endsWith(";")
      ) {
        while (i < lines.length && !(lines[i] ?? "").includes(" from ")) i++;
      }
      continue;
    }
    if (line.startsWith("}") && sawImport) continue;
    break;
  }
  const out: string[] = [];
  for (; i < lines.length; i++) {
    const line = (lines[i] ?? "").trim();
    if (line.startsWith("//")) out.push(line.replace(/^\/\/ ?/, ""));
    else if (line.startsWith("/*") || (out.length && line.startsWith("*"))) {
      out.push(line.replace(/^\/\*+\s?|\s*\*\/$|^\*\s?/g, ""));
      if (line.endsWith("*/")) continue;
    } else if (line === "" && out.length) out.push("");
    else break;
  }
  const text2 = out.join("\n").trim();
  return text2 || undefined;
}

export function readSource(dir: string): SourceInfo {
  const root = join(COMPONENTS_SRC, dir);
  const files = walk(root).sort();
  const texts = files.map((f) => readFileSync(join(root, f), "utf8"));
  const all = texts.join("\n");
  const slots = new Set<string>();
  for (const m of all.matchAll(
    /["']?data-slot["']?\s*[:=]\s*["'`]([a-z0-9-]+)["'`]/g,
  ))
    slots.add(m[1] as string);
  for (const m of all.matchAll(/data-\[slot=([a-z0-9-]+)\]/g)) void m;
  const baseUi = new Set<string>();
  const peers = new Set<string>();
  for (const m of all.matchAll(/from\s+["']([^"'.][^"']*)["']/g)) {
    const spec = m[1] as string;
    if (spec.startsWith("@base-ui/react/")) {
      const mod = spec.slice("@base-ui/react/".length);
      if (mod !== "use-render" && mod !== "merge-props") baseUi.add(mod);
      continue;
    }
    if (spec.startsWith("@base-ui/")) continue;
    const pkg = spec.startsWith("@")
      ? spec.split("/").slice(0, 2).join("/")
      : (spec.split("/")[0] as string);
    if (!OWN_DEPS.has(pkg)) peers.add(pkg);
  }
  const index = texts[files.indexOf("index.tsx")] ?? "";
  const info: SourceInfo = {
    dir,
    files,
    dataSlots: [...slots].sort(),
    baseUi: [...baseUi].sort(),
    peers: [...peers].sort(),
    stateful:
      /\bReact\.(useState|useEffect|useLayoutEffect|useReducer)\b|\buse(State|Effect|LayoutEffect|Reducer)\(/.test(
        all,
      ),
  };
  const header = headerComment(index);
  if (header) info.header = header;
  return info;
}

/** The package README's "Components without an upstream counterpart" table. */
export function readDivergences(): Map<string, string> {
  const readme = readFileSync(join(PKG, "README.md"), "utf8");
  const out = new Map<string, string>();
  const start = readme.indexOf("## Components without an upstream counterpart");
  if (start === -1) return out;
  for (const line of readme.slice(start).split("\n")) {
    const m = /^\|\s*(`[^|]+`)\s*\|\s*(.+?)\s*\|$/.exec(line);
    if (!m) continue;
    for (const sub of (m[1] as string).matchAll(/`\.\/([a-z0-9-]+)`/g))
      out.set(sub[1] as string, (m[2] as string).trim());
  }
  return out;
}

/** The package README's optional-peer table: subpath → package to install. */
export function readOptionalPeers(): Map<string, string> {
  const readme = readFileSync(join(PKG, "README.md"), "utf8");
  const out = new Map<string, string>();
  for (const line of readme.split("\n")) {
    const m = /^\|\s*(`\.\/[^|]+`)\s*\|\s*`([^`]+)`\s*\|$/.exec(line);
    if (!m) continue;
    for (const sub of (m[1] as string).matchAll(/`\.\/([a-z0-9-]+)`/g))
      out.set(sub[1] as string, m[2] as string);
  }
  return out;
}
