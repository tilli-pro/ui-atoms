/**
 * The AST layer every base-diff step stands on: one parser (`@babel/parser`, TypeScript +
 * JSX), one generic child walker, and span edits. A step never rewrites source text by
 * pattern: it parses, finds nodes, and replaces the exact byte range a node occupies.
 *
 * Why Babel: the repository is on TypeScript 7, whose package exposes no JS compiler API
 * to parse with; `@babel/parser` is pure JavaScript (no native binding, so the result
 * cannot depend on the platform CI runs on), parses TSX completely and gives every node
 * its source offsets, which is all a span-editing codemod needs.
 */
import { parse } from "@babel/parser";
import type * as t from "@babel/types";

export type { t };

export function parseSource(code: string, file: string): t.File {
  return parse(code, {
    sourceType: "module",
    sourceFilename: file,
    plugins: file.endsWith(".tsx") ? ["typescript", "jsx"] : ["typescript"],
  });
}

/** Keys that hold positions or comments rather than child nodes. */
const SKIP = new Set([
  "loc",
  "start",
  "end",
  "extra",
  "range",
  "leadingComments",
  "trailingComments",
  "innerComments",
  "comments",
  "tokens",
]);

function isNode(value: unknown): value is t.Node {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string"
  );
}

/** The direct child nodes of `node`, in source order. */
export function children(node: t.Node): t.Node[] {
  const out: t.Node[] = [];
  for (const key of Object.keys(node)) {
    if (SKIP.has(key)) continue;
    const value = (node as unknown as Record<string, unknown>)[key];
    if (Array.isArray(value)) {
      for (const item of value) if (isNode(item)) out.push(item);
    } else if (isNode(value)) out.push(value);
  }
  return out.sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
}

/** Depth-first pre-order walk. Returning `false` from `visit` skips that subtree. */
export function walk(
  node: t.Node,
  visit: (node: t.Node, parent: t.Node | null) => boolean | undefined,
  parent: t.Node | null = null,
): void {
  if (visit(node, parent) === false) return;
  for (const child of children(node)) walk(child, visit, node);
}

export interface Edit {
  start: number;
  end: number;
  text: string;
}

/** Apply non-overlapping span edits. Overlap is a bug in the step, so it throws. */
export function applyEdits(code: string, edits: readonly Edit[]): string {
  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1] as Edit;
    const cur = sorted[i] as Edit;
    if (cur.start < prev.end)
      throw new Error(
        `overlapping edits at ${prev.start}-${prev.end} and ${cur.start}-${cur.end}`,
      );
  }
  let out = code;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const e = sorted[i] as Edit;
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
  }
  return out;
}

export function span(node: t.Node): { start: number; end: number } {
  if (node.start == null || node.end == null)
    throw new Error(`node ${node.type} has no source range`);
  return { start: node.start, end: node.end };
}

export function text(code: string, node: t.Node): string {
  const { start, end } = span(node);
  return code.slice(start, end);
}

/** Every identifier name referenced anywhere under `root`, excluding `skip` subtrees. */
export function referencedNames(
  root: t.Node,
  skip: (node: t.Node) => boolean = () => false,
): Set<string> {
  const names = new Set<string>();
  walk(root, (node) => {
    if (skip(node)) return false;
    if (node.type === "Identifier" || node.type === "JSXIdentifier")
      names.add(node.name);
    return;
  });
  return names;
}
