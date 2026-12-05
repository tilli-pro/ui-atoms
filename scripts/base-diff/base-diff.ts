#!/usr/bin/env tsx
/**
 * base-diff: how far each component has moved from its pinned upstream base, with the
 * house conventions taken out.
 *
 *   pnpm base-diff                 the ranked summary: every record, plus components with no base
 *   pnpm base-diff <name>…         for a component (`badge`), a kit (`chat`), one kit file
 *                                  (`chat/chat-bubble`) or a vendored lib/hook
 *                                  (`hooks/use-media-query`): (a) the textual diff of the
 *                                  normalised base against ours, (b) the structural
 *                                  comparison — exports, and class tokens per data-slot
 *   pnpm base-diff --write         regenerate every committed record under divergences/
 *   pnpm base-diff --check         recompute offline; exit 1 naming every stale, missing or
 *                                  orphaned record. Runs in the required CI job.
 *
 * See CONTRIBUTING.md ("Base divergence records") for the refresh workflow, and the module
 * headers of normalise.ts / extract.ts / rules.ts for what is normalised, compared and
 * classified.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pool } from "./biome.js";
import { type Analysis, analyse, loadEnv } from "./pipeline.js";
import {
  buildIndex,
  existingRecordFiles,
  findings,
  INDEX,
  recordPath,
  serialise,
} from "./records.js";
import { cmp, loadTargets, outOfScope, ROOT, type Target } from "./targets.js";
import { unified } from "./text-diff.js";
import type { SlotDiff, TokenDiff } from "./compare.js";

export interface RunOptions {
  readonly root?: string;
  /** Where records are read from / written to (a copy, in tests). Defaults to `root`. */
  readonly recordsRoot?: string;
  readonly log?: (line: string) => void;
}

const LIMIT = Math.max(2, Math.min(8, availableParallelism()));

async function analyseAll(
  targets: readonly Target[],
  root: string,
): Promise<Analysis[]> {
  const env = loadEnv(root);
  return pool(targets, LIMIT, (t) => analyse(t, env));
}

/** Every record file and the index, path → exact bytes. */
export async function expectedFiles(
  root: string = ROOT,
): Promise<Map<string, string>> {
  const set = loadTargets(root);
  const analyses = await analyseAll(set.targets, root);
  const records = analyses.map((a) => a.record);
  const files = await pool(records, LIMIT, async (r) => {
    const path = recordPath(r);
    return [path, await serialise(r, path, root)] as const;
  });
  const index = buildIndex(records, set.noBase, outOfScope(set, root));
  files.push([INDEX, await serialise(index, INDEX, root)]);
  return new Map(files);
}

function fmtTokens(
  sign: "+" | "-",
  tokens: readonly string[] | undefined,
): string[] {
  return tokens?.length ? [`${sign} ${tokens.join(" ")}`] : [];
}

function fmtDiff(d: Partial<TokenDiff> | undefined, indent: string): string[] {
  return [...fmtTokens("+", d?.added), ...fmtTokens("-", d?.removed)].map(
    (l) => `${indent}${l}`,
  );
}

export function summarise(a: Analysis): string {
  const r = a.record;
  const out: string[] = [];
  out.push(
    `== ${r.source}/${r.id}  (${r.disposition}${r.reapply ? `; reapply ${r.reapply.join(", ")}` : ""}; ${r.shape} shape${r.rules ? `; rules: ${r.rules.join(", ")}` : ""})`,
    `   base ${r.base}`,
    `   ours ${r.ours}`,
    "",
    "-- (a) text: normalised base vs ours",
  );
  const diff = unified(a.ops, `${r.base} (normalised)`, r.ours);
  out.push(diff ? diff.trimEnd() : "   identical after normalisation");
  out.push("", "-- (b) structure");
  const s = a.structure;
  const exp = fmtDiff(s.exports, "     ");
  const typ = fmtDiff(s.types, "     ");
  if (exp.length) out.push("   exports", ...exp);
  if (typ.length) out.push("   type exports", ...typ);
  for (const [from, to] of Object.entries(s.moved))
    out.push(`   moved, classes unchanged: [${from}] -> [${to}]`);
  const slots = Object.entries(s.slots) as [string, SlotDiff][];
  for (const [slot, d] of slots) {
    out.push(`   [${slot}]`);
    const unexplained = fmtDiff(d, "     ");
    out.push(
      ...(unexplained.length
        ? unexplained
        : ["     (no unexplained difference)"]),
    );
    if (d.explained)
      out.push(
        `     explained by ${d.explained.rule}:`,
        ...fmtDiff(d.explained, "       "),
      );
    for (const [cond, v] of Object.entries(d.variants ?? {}))
      out.push(`     when ${cond}:`, ...fmtDiff(v, "       "));
  }
  if (
    !(exp.length || typ.length) &&
    slots.length === 0 &&
    Object.keys(s.moved).length === 0
  )
    out.push("   no structural difference");
  const c = r.summary;
  out.push(
    "",
    `-- summary: ${c.unexplained} unexplained token(s), ${c.explained} explained, ${c.exports} export change(s), ${c.moved} moved, text ${c.text}`,
  );
  return out.join("\n");
}

export async function run(
  argv: readonly string[],
  opts: RunOptions = {},
): Promise<number> {
  const root = opts.root ?? ROOT;
  const recordsRoot = opts.recordsRoot ?? root;
  const log = opts.log ?? ((l: string) => console.log(l));
  const write = argv.includes("--write");
  const check = argv.includes("--check");
  const names = argv.filter((a) => !a.startsWith("--"));

  if (write || check) {
    const expected = await expectedFiles(root);
    if (write) {
      for (const path of existingRecordFiles(recordsRoot))
        if (!expected.has(path)) rmSync(join(recordsRoot, path));
      for (const [path, bytes] of expected) {
        mkdirSync(dirname(join(recordsRoot, path)), { recursive: true });
        writeFileSync(join(recordsRoot, path), bytes);
      }
      log(
        `base-diff: wrote ${expected.size} file(s) under scripts/base-diff/divergences/`,
      );
      return 0;
    }
    const bad = findings(recordsRoot, expected);
    if (bad.length === 0) {
      log(`base-diff: ${expected.size} record file(s) up to date`);
      return 0;
    }
    for (const f of bad) log(`base-diff: ${f.problem}: ${f.path}`);
    log(
      "base-diff: the committed divergence records do not match the tree. Run `pnpm base-diff --write`, review the record diff, and commit it with the change that caused it.",
    );
    return 1;
  }

  const set = loadTargets(root);
  const { targets, noBase } = set;
  if (names.length === 0) {
    const analyses = await analyseAll(targets, root);
    const rows = analyses
      .map((a) => a.record)
      .sort(
        (x, y) =>
          y.summary.unexplained - x.summary.unexplained ||
          y.text.added + y.text.removed - (x.text.added + x.text.removed) ||
          cmp(x.id, y.id),
      );
    log("unexplained  explained  exports  text        record");
    for (const r of rows)
      log(
        `${String(r.summary.unexplained).padStart(11)}  ${String(r.summary.explained).padStart(9)}  ${String(r.summary.exports).padStart(7)}  ${r.summary.text.padEnd(10)}  ${r.source}/${r.id}`,
      );
    log("");
    for (const n of noBase) log(`no base: ${n.component} — ${n.reason}`);
    for (const o of outOfScope(set, root))
      log(`not compared: src/${o.path} — ${o.reason}`);
    return 0;
  }

  let status = 0;
  const selected: Target[] = [];
  for (const name of names) {
    const hit = targets.filter(
      (t) =>
        t.id === name || t.component === name || `${t.source}/${t.id}` === name,
    );
    if (hit.length > 0) {
      selected.push(...hit);
      continue;
    }
    const nb = noBase.find((n) => n.component === name);
    if (nb) log(`== ${name}: no base — ${nb.reason}`);
    else {
      log(`base-diff: unknown component "${name}"`);
      status = 1;
    }
  }
  const analyses = await analyseAll(selected, root);
  for (const a of analyses) log(`${summarise(a)}\n`);
  return status;
}

if (
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === resolve(import.meta.dirname, "base-diff.ts")
) {
  run(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err: unknown) => {
      console.error(err instanceof Error ? err.stack : err);
      process.exit(2);
    },
  );
}
