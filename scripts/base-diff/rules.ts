/**
 * House rules that change class strings deterministically, so base-diff can say which
 * differences they explain. A rule is only here if the repository writes it down
 * somewhere it is enforced; base-diff reads that place rather than keeping a copy.
 *
 * Today there is one: the size-ramp hold-back, whose file list and layout exceptions are
 * the `HOLD_BACK` / `LAYOUT_EXCEPTIONS` constants of
 * `packages/ui-atoms/__tests__/size-ramp-holdback.test.ts`, parsed from that file.
 *
 * Considered and not made rules: the per-file deliberate changes in component header
 * comments (`segmented-control` dropping `dark:bg-input`, the `data-disabled:` notes in
 * checkbox/radio-group) are decisions about one file each, recorded in that file's
 * committed divergence record instead; the LIVE_IDS are per-component API decisions
 * (props, exports, cookies) with no mechanical class transform behind them; "token
 * remap" is declared a no-op by the files that carry that disposition.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSource, type t } from "./ast.js";
import { ROOT, SRC } from "./targets.js";

export const SIZE_RAMP = "size-ramp-holdback";
export const HOLDBACK_TEST =
  "packages/ui-atoms/__tests__/size-ramp-holdback.test.ts";

export interface SizeRampRule {
  /** Repo-relative paths of the files the hold-back binds. */
  readonly files: ReadonlySet<string>;
  /** Per file, `sm:` classes allowed as-is because they are not half of a size pair. */
  readonly exceptions: Readonly<Record<string, readonly string[]>>;
}

function stringArray(node: t.Node | null | undefined, what: string): string[] {
  if (node?.type !== "ArrayExpression")
    throw new Error(`${HOLDBACK_TEST}: ${what} is not an array literal`);
  return node.elements.map((e) => {
    if (e?.type !== "StringLiteral")
      throw new Error(`${HOLDBACK_TEST}: ${what} holds a non-string entry`);
    return e.value;
  });
}

/** Read the hold-back's file list and exceptions out of its test, by AST. */
export function loadSizeRampRule(root: string = ROOT): SizeRampRule {
  const code = readFileSync(join(root, HOLDBACK_TEST), "utf8");
  return parseSizeRampRule(code);
}

export function parseSizeRampRule(code: string): SizeRampRule {
  const ast = parseSource(code, HOLDBACK_TEST);
  let files: string[] | null = null;
  const exceptions: Record<string, string[]> = {};
  for (const stmt of ast.program.body) {
    if (stmt.type !== "VariableDeclaration") continue;
    for (const d of stmt.declarations) {
      if (d.id.type !== "Identifier") continue;
      let init = d.init;
      while (
        init &&
        (init.type === "TSAsExpression" ||
          init.type === "TSSatisfiesExpression")
      )
        init = init.expression;
      if (d.id.name === "HOLD_BACK") files = stringArray(init, "HOLD_BACK");
      if (d.id.name === "LAYOUT_EXCEPTIONS") {
        if (init?.type !== "ObjectExpression")
          throw new Error(
            `${HOLDBACK_TEST}: LAYOUT_EXCEPTIONS is not an object`,
          );
        for (const p of init.properties) {
          if (p.type !== "ObjectProperty" || p.key.type !== "StringLiteral")
            throw new Error(
              `${HOLDBACK_TEST}: unexpected LAYOUT_EXCEPTIONS key`,
            );
          exceptions[`${SRC}/${p.key.value}`] = stringArray(
            p.value,
            `LAYOUT_EXCEPTIONS["${p.key.value}"]`,
          );
        }
      }
    }
  }
  if (!files) throw new Error(`${HOLDBACK_TEST}: no HOLD_BACK list found`);
  return {
    files: new Set(files.map((f) => `${SRC}/${f}`)),
    exceptions,
  };
}

/** Split at the last `:` outside brackets/parens: `[&_svg]:hover:size-4` → variants, utility. */
export function splitVariants(cls: string): [string, string] {
  let depth = 0;
  for (let i = cls.length - 1; i >= 0; i--) {
    const ch = cls[i];
    if (ch === "]" || ch === ")") depth++;
    else if (ch === "[" || ch === "(") depth--;
    else if (ch === ":" && depth === 0)
      return [cls.slice(0, i + 1), cls.slice(i + 1)];
  }
  return ["", cls];
}

const VALUE_SEGMENT =
  /^(\d+(\.\d+)?|\d+\/\d+|px|xs|sm|md|lg|xl|\dxl|base|full|auto|screen|min|max|fit|none|lh)$/;

const LEADING_SIGN = /^[-!]/;
const MODIFIER = /\/[^/]+$/;

/**
 * The utility a class sets, without its value: `h-8.5` → `h`, `min-w-5.5` → `min-w`,
 * `text-base/4.5` → `text`, `px-[calc(…)]` → `px`, `[--thumb-size:--spacing(5)]` →
 * `[--thumb-size`. Two classes with the same variants and the same root set one thing.
 */
export function utilityRoot(utility: string): string {
  const u = utility.replace(LEADING_SIGN, "");
  if (u.startsWith("[")) {
    const colon = u.indexOf(":");
    return colon === -1 ? u : u.slice(0, colon);
  }
  const bracket = u.indexOf("-[");
  if (bracket !== -1) return u.slice(0, bracket);
  const noModifier = u.replace(MODIFIER, "");
  const segments = noModifier.split("-");
  while (segments.length > 1 && VALUE_SEGMENT.test(segments.at(-1) as string))
    segments.pop();
  return segments.join("-");
}

/**
 * Apply the hold-back to one class string's tokens: every `X … sm:Y` pair (same
 * variants, same utility) collapses to `Y`; an `sm:` class with no partner, or one the
 * file lists as a layout exception, is left as it is.
 */
export function collapseSizeRamp(
  tokens: readonly string[],
  exceptions: readonly string[] = [],
): string[] {
  const out = [...tokens];
  const removed = new Set<number>();
  for (let i = 0; i < out.length; i++) {
    const tok = out[i] as string;
    if (!tok.startsWith("sm:") || exceptions.includes(tok)) continue;
    const [variants, utility] = splitVariants(tok.slice(3));
    const root = utilityRoot(utility);
    const partner = out.findIndex((other, j) => {
      if (j === i || removed.has(j) || other.startsWith("sm:")) return false;
      const [v, u] = splitVariants(other);
      return v === variants && utilityRoot(u) === root;
    });
    if (partner === -1) continue;
    removed.add(partner);
    out[i] = tok.slice(3);
  }
  return out.filter((_, j) => !removed.has(j));
}
