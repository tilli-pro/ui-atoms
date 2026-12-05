/**
 * Structural comparison of two extracted files, and the size-ramp classification.
 *
 * Tokens are compared per slot as sets, flattened over conditions, so moving a class
 * from an inline ternary into a cva variant is not a difference. Where both sides derive
 * the same condition label (`size=sm`), that condition is also compared on its own, so a
 * class that moved between variants is reported where it moved.
 *
 * For a file the size-ramp hold-back binds, the base is extracted twice — as written and
 * with every `X sm:Y` pair collapsed — and only what survives the collapse is
 * "unexplained"; what the collapse accounts for is reported separately as `explained`.
 */

import { type Classes, flatten, type Structure } from "./extract.js";
import { cmp } from "./targets.js";

export interface TokenDiff {
  added: string[];
  removed: string[];
}

export interface SlotDiff extends TokenDiff {
  /** Differences the named rule accounts for. */
  explained?: { rule: string } & TokenDiff;
  /** Per condition both sides derive, the unexplained difference under it. */
  variants?: Record<string, TokenDiff>;
}

export interface StructuralDiff {
  exports: TokenDiff;
  types: TokenDiff;
  /** A class set found under one key in the base and under another in ours, unchanged:
   *  base key → our key. Reported instead of as a removal plus an addition. */
  moved: Record<string, string>;
  slots: Record<string, SlotDiff>;
}

const sorted = (xs: Iterable<string>): string[] => [...xs].sort(cmp);

export function setDiff(
  base: ReadonlySet<string>,
  ours: ReadonlySet<string>,
): TokenDiff {
  return {
    added: sorted([...ours].filter((x) => !base.has(x))),
    removed: sorted([...base].filter((x) => !ours.has(x))),
  };
}

const empty = (d: TokenDiff): boolean =>
  d.added.length === 0 && d.removed.length === 0;

function minus(a: readonly string[], b: readonly string[]): string[] {
  const s = new Set(b);
  return a.filter((x) => !s.has(x));
}

export function compareStructure(
  base: Structure,
  ours: Structure,
  ruled?: { rule: string; base: Structure },
): StructuralDiff {
  const effective = ruled ? ruled.base : base;
  const moved = pairMoves(effective, ours);
  const movedFrom = new Set(Object.keys(moved));
  const movedTo = new Set(Object.values(moved));
  const keys = sorted(
    new Set([
      ...base.slots.keys(),
      ...effective.slots.keys(),
      ...ours.slots.keys(),
    ]),
  ).filter((k) => !(movedFrom.has(k) || movedTo.has(k)));
  const slots: Record<string, SlotDiff> = {};
  for (const key of keys) {
    const o = ours.slots.get(key);
    const raw = setDiff(flatten(base.slots.get(key)), flatten(o));
    const eff = ruled
      ? setDiff(flatten(effective.slots.get(key)), flatten(o))
      : raw;
    const slot: SlotDiff = { added: eff.added, removed: eff.removed };
    if (ruled) {
      const explained = {
        rule: ruled.rule,
        added: minus(raw.added, eff.added),
        removed: minus(raw.removed, eff.removed),
      };
      if (!empty(explained)) slot.explained = explained;
    }
    const variants = variantDiffs(effective.slots.get(key), o);
    if (Object.keys(variants).length > 0) slot.variants = variants;
    if (!empty(slot) || slot.explained || slot.variants) slots[key] = slot;
  }
  return {
    exports: setDiff(new Set(base.exports), new Set(ours.exports)),
    types: setDiff(new Set(base.types), new Set(ours.types)),
    moved,
    slots,
  };
}

/**
 * Keys on one side only whose flattened class sets are identical, paired in key order.
 * Several base keys may map to one key of ours: a part the base repeats inline that we
 * extracted into one shared component.
 */
function pairMoves(base: Structure, ours: Structure): Record<string, string> {
  const sig = (s: Set<string>) => sorted(s).join(" ");
  const oursOnly = sorted(ours.slots.keys()).filter((k) => !base.slots.has(k));
  const baseOnly = sorted(base.slots.keys()).filter(
    (k) => !ours.slots.has(k) && sig(flatten(base.slots.get(k))) !== "",
  );
  const out: Record<string, string> = {};
  const taken = new Set<string>();
  // One to one first, so two identical base parts pair with two identical parts of
  // ours; only what is left over may share a target.
  for (const shared of [false, true])
    for (const key of baseOnly) {
      if (key in out) continue;
      const s = sig(flatten(base.slots.get(key)));
      const match = oursOnly.find(
        (k) =>
          (shared || !taken.has(k)) && sig(flatten(ours.slots.get(k))) === s,
      );
      if (match === undefined) continue;
      taken.add(match);
      out[key] = match;
    }
  return Object.fromEntries(
    Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

function variantDiffs(
  base: Classes | undefined,
  ours: Classes | undefined,
): Record<string, TokenDiff> {
  const out: Record<string, TokenDiff> = {};
  if (!(base && ours)) return out;
  for (const label of sorted(base.keys())) {
    if (label === "" || !ours.has(label)) continue;
    const d = setDiff(
      base.get(label) as Set<string>,
      ours.get(label) as Set<string>,
    );
    if (!empty(d)) out[label] = d;
  }
  return out;
}

export interface Counts {
  /** Tokens added + removed across slots that no rule explains. */
  unexplained: number;
  /** Tokens a rule explains. */
  explained: number;
  /** Value and type export names added + removed. */
  exports: number;
  /** Class sets that moved, unchanged, to another key. */
  moved: number;
}

export function counts(diff: StructuralDiff): Counts {
  let unexplained = 0;
  let explained = 0;
  for (const s of Object.values(diff.slots)) {
    unexplained += s.added.length + s.removed.length;
    explained +=
      (s.explained?.added.length ?? 0) + (s.explained?.removed.length ?? 0);
  }
  const exports =
    diff.exports.added.length +
    diff.exports.removed.length +
    diff.types.added.length +
    diff.types.removed.length;
  return {
    unexplained,
    explained,
    exports,
    moved: Object.keys(diff.moved).length,
  };
}
