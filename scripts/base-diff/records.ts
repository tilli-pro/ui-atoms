/**
 * The committed divergence records: one JSON file per locked upstream file, at
 * `scripts/base-diff/divergences/<source>/<lock key>.json` (so the tree mirrors
 * `.coss-base/` and `.shadcn-base/`), plus `index.json` — every component, its records'
 * summaries, and the components that have no base and why.
 *
 * Records are formatted by Biome like every other JSON file in the repository, so
 * `pnpm lint` and `--check` agree on the bytes. They hold no timestamps and no absolute
 * paths, and every list in them is sorted, so regenerating an unchanged tree is a no-op.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { biomeFormat } from "./biome.js";
import type { DivergenceRecord } from "./pipeline.js";
import type { NoBase, OutOfScope, Target } from "./targets.js";

export const RECORD_DIR = "scripts/base-diff/divergences";
export const INDEX = `${RECORD_DIR}/index.json`;

export function recordPath(t: Pick<Target, "source" | "id">): string {
  return posix.join(RECORD_DIR, t.source, `${t.id}.json`);
}

/** Drop empty arrays and objects so a record carries only what differs. */
function compact(_key: string, value: unknown): unknown {
  if (Array.isArray(value) && value.length === 0) return;
  if (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === 0
  )
    return;
  return value;
}

export function serialise(
  value: unknown,
  path: string,
  root: string,
): Promise<string> {
  return biomeFormat(`${JSON.stringify(value, compact, 2)}\n`, path, root);
}

export interface IndexFile {
  /** `<source>/<id>` → one-line summary, so the whole tree reads as a ranked table. */
  records: Record<string, string>;
  noBase: Record<string, string>;
  outOfScope: Record<string, string>;
}

export function summaryLine(r: DivergenceRecord): string {
  const s = r.summary;
  return `unexplained ${s.unexplained}, explained ${s.explained}, exports ${s.exports}, moved ${s.moved}, text ${s.text}`;
}

export function buildIndex(
  records: readonly DivergenceRecord[],
  noBase: readonly NoBase[],
  outOfScope: readonly OutOfScope[],
): IndexFile {
  const out: IndexFile = { records: {}, noBase: {}, outOfScope: {} };
  for (const r of records) out.records[`${r.source}/${r.id}`] = summaryLine(r);
  for (const n of noBase) out.noBase[n.component] = n.reason;
  for (const o of outOfScope) out.outOfScope[`src/${o.path}`] = o.reason;
  return out;
}

/** Every `.json` under the record directory, repo-relative. */
export function existingRecordFiles(root: string): string[] {
  const out: string[] = [];
  const dir = join(root, RECORD_DIR);
  if (!existsSync(dir)) return out;
  const walkDir = (rel: string) => {
    for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
      const p = posix.join(rel, e.name);
      if (e.isDirectory()) walkDir(p);
      else if (e.name.endsWith(".json")) out.push(p);
    }
  };
  walkDir(RECORD_DIR);
  return out.sort();
}

export interface Finding {
  path: string;
  problem: "stale" | "missing" | "orphaned";
}

/** Compare the expected files (path → bytes) with what is on disk. */
export function findings(
  root: string,
  expected: ReadonlyMap<string, string>,
): Finding[] {
  const out: Finding[] = [];
  for (const [path, bytes] of expected) {
    const abs = join(root, path);
    if (!existsSync(abs)) out.push({ path, problem: "missing" });
    else if (readFileSync(abs, "utf8") !== bytes)
      out.push({ path, problem: "stale" });
  }
  for (const path of existingRecordFiles(root))
    if (!expected.has(path)) out.push({ path, problem: "orphaned" });
  return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}
