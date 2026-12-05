/**
 * What base-diff compares: every locked upstream file paired with the file of ours it
 * was ported to, plus every component that has no base at all (and why).
 *
 * The two lock files are the list: a file is a target exactly when `fetch-coss` /
 * `fetch-shadcn` pin it, so a refresh that adds or drops an upstream file adds or drops
 * a record without anyone editing this module.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix, resolve } from "node:path";
import {
  COMPONENTS,
  COSS_LIBS,
  type ComponentEntry,
} from "../coss/manifest.js";
import { SHADCN_COMPONENTS } from "../shadcn/manifest.js";

export const ROOT = resolve(import.meta.dirname, "..", "..");
export const PKG = "packages/ui-atoms";
export const SRC = `${PKG}/src`;

export type BaseSource = "coss" | "shadcn";

export interface Target {
  /** Record id: the lock key (`badge`, `chat/chat-bubble`, `hooks/use-media-query`). */
  readonly id: string;
  readonly source: BaseSource;
  /** The COMPONENTS entry name, or `lib` for a COSS_LIBS file. */
  readonly component: string;
  /** Repo-relative POSIX path of the vendored base. */
  readonly base: string;
  /** Repo-relative POSIX path of our file. */
  readonly ours: string;
  readonly disposition: string;
  readonly reapply: readonly string[];
}

export interface NoBase {
  readonly component: string;
  readonly reason: string;
}

interface LockFile {
  files: Record<string, { registry: string; base: string }>;
}

function readLock(root: string, rel: string): LockFile {
  return JSON.parse(readFileSync(join(root, rel), "utf8")) as LockFile;
}

const registryOf = (c: ComponentEntry): string => c.registry ?? c.name;

export interface TargetSet {
  readonly targets: readonly Target[];
  readonly noBase: readonly NoBase[];
}

export function loadTargets(root: string = ROOT): TargetSet {
  const targets: Target[] = [];
  const covered = new Set<string>();

  const coss = readLock(root, "scripts/coss/coss-lock.json").files;
  for (const [key, entry] of Object.entries(coss)) {
    const base = posix.join(".coss-base", entry.base);
    const lib = COSS_LIBS.find((l) => l.base === entry.base);
    if (lib) {
      targets.push({
        id: key,
        source: "coss",
        component: "lib",
        base,
        ours: `${SRC}/${lib.dest}`,
        disposition: "take-upstream-wholesale",
        reapply: [],
      });
      continue;
    }
    const comp = COMPONENTS.find(
      (c) => c.source !== "shadcn" && registryOf(c) === entry.registry,
    );
    if (!comp)
      throw new Error(
        `coss-lock.json key "${key}" matches no COMPONENTS or COSS_LIBS entry`,
      );
    covered.add(comp.name);
    const ours = comp.multiFile
      ? `${SRC}/components/${entry.base}`
      : `${SRC}/components/${comp.name}/index.tsx`;
    targets.push({
      id: key,
      source: "coss",
      component: comp.name,
      base,
      ours,
      disposition: comp.disposition,
      reapply: comp.reapply,
    });
  }

  const shadcn = readLock(root, "scripts/shadcn/shadcn-lock.json").files;
  for (const [key, entry] of Object.entries(shadcn)) {
    const comp = SHADCN_COMPONENTS.find((c) => c.registry === entry.registry);
    const cossEntry = COMPONENTS.find((c) => c.name === comp?.name);
    if (!comp)
      throw new Error(
        `shadcn-lock.json key "${key}" matches no SHADCN_COMPONENTS entry`,
      );
    covered.add(comp.name);
    targets.push({
      id: key,
      source: "shadcn",
      component: comp.name,
      base: posix.join(".shadcn-base", entry.base),
      ours: `${SRC}/components/${comp.name}/index.tsx`,
      disposition: comp.disposition,
      reapply: cossEntry?.reapply ?? comp.reapply,
    });
  }

  const noBase: NoBase[] = [];
  for (const c of COMPONENTS) {
    if (covered.has(c.name)) continue;
    noBase.push({
      component: c.name,
      reason:
        c.disposition === "tilli-only"
          ? "tilli-only: no upstream counterpart"
          : `${c.source} entry with no locked registry file`,
    });
  }
  const dirs = readdirSync(join(root, SRC, "components"), {
    withFileTypes: true,
  })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  for (const dir of dirs)
    if (!COMPONENTS.some((c) => c.name === dir))
      noBase.push({
        component: dir,
        reason: "not in scripts/coss/manifest.ts",
      });

  for (const t of targets) {
    if (!existsSync(join(root, t.base)))
      throw new Error(`${t.id}: base ${t.base} is missing (run fetch-coss)`);
    if (!existsSync(join(root, t.ours)))
      throw new Error(`${t.id}: ${t.ours} is missing`);
  }

  targets.sort((a, b) => cmp(`${a.source}/${a.id}`, `${b.source}/${b.id}`));
  noBase.sort((a, b) => cmp(a.component, b.component));
  return { targets, noBase };
}

/** Code-unit order: the one ordering that is the same on every machine and locale. */
export function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

const REGISTRY_IMPORT = /^@\/registry\/[^/]+\/(ui|lib|hooks)\/(.+)$/;

/**
 * Where a registry import lands in this package, as a path under `src/`. `null` when it
 * has no counterpart here (the import is then left as written and shows in the diff).
 */
export function registryImportTarget(spec: string): string | null {
  if (spec === "cn") return "utils.ts";
  const m = REGISTRY_IMPORT.exec(spec);
  if (!m) return null;
  const [, kind, rest] = m as unknown as [string, string, string];
  if (kind === "lib" && rest === "utils") return "utils.ts";
  if (kind === "ui") {
    const comp = COMPONENTS.find((c) => registryOf(c) === rest && !c.multiFile);
    return `components/${comp?.name ?? rest}/index.tsx`;
  }
  const lib = COSS_LIBS.find((l) => l.base === `${kind}/${rest}.ts`);
  return lib ? lib.dest : `${kind}/${rest}.ts`;
}

export interface OutOfScope {
  /** Path under `src/`. */
  readonly path: string;
  readonly reason: string;
}

const SCOPE_REASONS: readonly [RegExp, string][] = [
  [
    /^components\/chat\/index\.tsx$/,
    "our barrel: coss serves the chat kit without one",
  ],
  [/^hooks\/index\.ts$/, "our barrel for the vendored hooks"],
  [
    /^utils\.ts$/,
    "`cn`: coss's lib/utils is not a locked registry file, so there is no base",
  ],
  [
    /\.css$/,
    "CSS: coss keeps its styles outside the registry; base-diff compares TS/TSX only",
  ],
  [
    /^(formatters\.ts|theme\/)/,
    "tilli-only module with no upstream counterpart",
  ],
];

/**
 * Every file under `src/` that base-diff does not compare and is not inside a component
 * already listed as having no base — named, with the reason, so nothing is skipped
 * silently. A new file lands here (and so in index.json) until it is given a base.
 */
export function outOfScope(set: TargetSet, root: string = ROOT): OutOfScope[] {
  const compared = new Set(set.targets.map((t) => t.ours));
  const noBaseDirs = set.noBase.map((n) => `${SRC}/components/${n.component}/`);
  const out: OutOfScope[] = [];
  const visit = (rel: string) => {
    for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
      const p = `${rel}/${e.name}`;
      if (e.isDirectory()) visit(p);
      else if (!(compared.has(p) || noBaseDirs.some((d) => p.startsWith(d)))) {
        const path = p.slice(SRC.length + 1);
        const reason =
          SCOPE_REASONS.find(([re]) => re.test(path))?.[1] ??
          "no locked upstream file";
        out.push({ path, reason });
      }
    }
  };
  visit(SRC);
  return out.sort((a, b) => cmp(a.path, b.path));
}
