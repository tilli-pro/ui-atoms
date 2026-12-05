/**
 * A line diff that is ours, so its output cannot change with a git or library upgrade:
 * longest common subsequence over lines (after trimming the common head and tail), with
 * a fixed tie-break, rendered as unified hunks.
 */
import { createHash } from "node:crypto";

export type Op = { kind: " " | "-" | "+"; line: string };

export function diffLines(a: readonly string[], b: readonly string[]): Op[] {
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  const A = a.slice(head, a.length - tail);
  const B = b.slice(head, b.length - tail);
  const n = A.length;
  const m = B.length;
  // lcs[i][j] = LCS length of A[i..] and B[j..], row-major in one typed array.
  const w = m + 1;
  const lcs = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i * w + j] =
        A[i] === B[j]
          ? (lcs[(i + 1) * w + j + 1] as number) + 1
          : Math.max(
              lcs[(i + 1) * w + j] as number,
              lcs[i * w + j + 1] as number,
            );
  const ops: Op[] = a.slice(0, head).map((line) => ({ kind: " ", line }));
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      ops.push({ kind: " ", line: A[i] as string });
      i++;
      j++;
    } else if (
      (lcs[(i + 1) * w + j] as number) >= (lcs[i * w + j + 1] as number)
    ) {
      ops.push({ kind: "-", line: A[i] as string });
      i++;
    } else {
      ops.push({ kind: "+", line: B[j] as string });
      j++;
    }
  }
  for (; i < n; i++) ops.push({ kind: "-", line: A[i] as string });
  for (; j < m; j++) ops.push({ kind: "+", line: B[j] as string });
  for (const line of a.slice(a.length - tail)) ops.push({ kind: " ", line });
  return ops;
}

export function toLines(text: string): string[] {
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

/** Unified diff text with `context` lines around each change; "" when equal. */
export function unified(
  ops: readonly Op[],
  fromLabel: string,
  toLabel: string,
  context = 3,
): string {
  const changed = ops
    .map((op, idx) => (op.kind === " " ? -1 : idx))
    .filter((idx) => idx >= 0);
  if (changed.length === 0) return "";
  const out = [`--- ${fromLabel}`, `+++ ${toLabel}`];
  // Group change indices into hunks whose context windows touch.
  const hunks: [number, number][] = [];
  for (const idx of changed) {
    const lo = Math.max(0, idx - context);
    const hi = Math.min(ops.length - 1, idx + context);
    const last = hunks.at(-1);
    if (last && lo <= last[1] + 1) last[1] = hi;
    else hunks.push([lo, hi]);
  }
  // Line numbers at every op index.
  const aAt: number[] = [];
  const bAt: number[] = [];
  let an = 1;
  let bn = 1;
  for (const op of ops) {
    aAt.push(an);
    bAt.push(bn);
    if (op.kind !== "+") an++;
    if (op.kind !== "-") bn++;
  }
  for (const [lo, hi] of hunks) {
    const slice = ops.slice(lo, hi + 1);
    const aLen = slice.filter((o) => o.kind !== "+").length;
    const bLen = slice.filter((o) => o.kind !== "-").length;
    out.push(
      `@@ -${aAt[lo]},${aLen} +${bAt[lo]},${bLen} @@`,
      ...slice.map((o) => `${o.kind}${o.line}`),
    );
  }
  return `${out.join("\n")}\n`;
}

export interface TextMeasure {
  readonly added: number;
  readonly removed: number;
  /** Digest of the changed lines in order, without line numbers: it moves only when
   *  what differs moves, not when an unrelated edit shifts the file. */
  readonly digest: string;
}

export function measure(ops: readonly Op[]): TextMeasure {
  const changed = ops.filter((o) => o.kind !== " ");
  const hash = createHash("sha256");
  for (const o of changed) hash.update(`${o.kind}${o.line}\n`);
  return {
    added: changed.filter((o) => o.kind === "+").length,
    removed: changed.filter((o) => o.kind === "-").length,
    digest: `sha256:${hash.digest("hex").slice(0, 16)}`,
  };
}
