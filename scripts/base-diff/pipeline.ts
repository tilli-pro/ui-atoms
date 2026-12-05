/**
 * One target end to end: normalise both sides, diff the text, extract and compare the
 * structure, and build the record that is committed for it.
 */
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { parseSource, walk } from "./ast.js";
import { biomeFormat, biomeLintFix, biomeTailwindNames } from "./biome.js";
import { compareStructure, counts, type StructuralDiff } from "./compare.js";
import { extractStructure, type Structure } from "./extract.js";
import {
  normaliseBase,
  normaliseOurs,
  oursShape,
  type Shape,
} from "./normalise.js";
import {
  collapseSizeRamp,
  loadSizeRampRule,
  SIZE_RAMP,
  type SizeRampRule,
} from "./rules.js";
import {
  type BaseSource,
  PKG,
  ROOT,
  registryImportTarget,
  SRC,
  type Target,
} from "./targets.js";
import {
  diffLines,
  measure,
  type Op,
  type TextMeasure,
  toLines,
} from "./text-diff.js";

export interface Env {
  readonly root: string;
  readonly rule: SizeRampRule;
  /** Repo-relative paths `use-client.json` lists as client modules. */
  readonly client: ReadonlySet<string>;
}

export function loadEnv(root: string = ROOT): Env {
  const json = JSON.parse(
    readFileSync(join(root, PKG, "use-client.json"), "utf8"),
  ) as { client: string[] };
  return {
    root,
    rule: loadSizeRampRule(root),
    client: new Set(json.client.map((p) => `${PKG}/${p}`)),
  };
}

export interface DivergenceRecord {
  id: string;
  source: BaseSource;
  base: string;
  ours: string;
  disposition: string;
  reapply?: string[];
  shape: Shape;
  rules?: string[];
  summary: {
    unexplained: number;
    explained: number;
    exports: number;
    moved: number;
    text: string;
  };
  exports?: { added?: string[]; removed?: string[] };
  types?: { added?: string[]; removed?: string[] };
  moved?: StructuralDiff["moved"];
  slots?: StructuralDiff["slots"];
  text: TextMeasure;
}

export interface Analysis {
  readonly target: Target;
  readonly normalisedBase: string;
  readonly normalisedOurs: string;
  readonly ops: Op[];
  readonly structure: StructuralDiff;
  readonly record: DivergenceRecord;
}

const BASE_DIR = /^\.(?:coss|shadcn)-base\/(.+)$/;
const SOURCE_EXT = /\.[cm]?[jt]sx?$/;
const INDEX_SUFFIX = /\/index$/;

/**
 * A side-independent name for an imported module, so the same import reads the same in
 * the base and in ours: `@/registry/default/ui/button` and `../button/index.js` are both
 * `components/button`; a kit sibling is `components/chat/chat-message-layout` from either
 * tree. Anything else (a package) is its specifier.
 */
export function moduleId(from: string, spec: string): string {
  let p: string | null = null;
  if (spec.startsWith("./") || spec.startsWith("../")) {
    const joined = posix.normalize(posix.join(posix.dirname(from), spec));
    if (joined.startsWith(`${SRC}/`)) p = joined.slice(SRC.length + 1);
    else {
      const m = BASE_DIR.exec(joined);
      const rest = m?.[1];
      if (rest?.startsWith("chat/")) p = `components/${rest}`;
      else if (rest?.startsWith("hooks/") || rest?.startsWith("lib/"))
        p = registryImportTarget(
          `@/registry/default/${rest.replace(SOURCE_EXT, "")}`,
        );
      else if (rest)
        p = registryImportTarget(
          `@/registry/default/ui/${rest.replace(SOURCE_EXT, "")}`,
        );
    }
  } else p = registryImportTarget(spec);
  if (p === null) return spec;
  return p.replace(SOURCE_EXT, "").replace(INDEX_SUFFIX, "");
}

function structureOf(
  code: string,
  path: string,
  transform?: (tokens: string[]) => string[],
): Structure {
  return extractStructure({
    path,
    code,
    moduleId: (spec) => moduleId(path, spec),
    ...(transform ? { transform } : {}),
  });
}

function nonEmpty(d: { added: string[]; removed: string[] }) {
  if (d.added.length === 0 && d.removed.length === 0) return;
  return {
    ...(d.added.length ? { added: d.added } : {}),
    ...(d.removed.length ? { removed: d.removed } : {}),
  };
}

/**
 * TypeScript rejects an element that carries one attribute twice, so a normalised base
 * that does was corrupted on the way (Biome's attribute-sort assist has done exactly
 * that; see `sortJsxAttributes`). Fail rather than record a diff that is not upstream's.
 */
export function assertNoDuplicateAttributes(code: string, file: string): void {
  if (!file.endsWith(".tsx")) return;
  walk(parseSource(code, file), (node) => {
    if (node.type !== "JSXOpeningElement") return;
    const seen = new Set<string>();
    for (const attr of node.attributes) {
      if (attr.type !== "JSXAttribute" || attr.name.type !== "JSXIdentifier")
        continue;
      if (seen.has(attr.name.name))
        throw new Error(
          `base-diff: normalising ${file} duplicated the attribute \`${attr.name.name}\` (line ${attr.loc?.start.line}); the normaliser or Biome changed the code`,
        );
      seen.add(attr.name.name);
    }
  });
}

export async function analyse(target: Target, env: Env): Promise<Analysis> {
  const read = (p: string) => readFileSync(join(env.root, p), "utf8");
  const baseCode = read(target.base);
  const oursCode = read(target.ours);
  const { shape, inline, annotates, aliases } = oursShape(
    oursCode,
    target.ours,
  );
  const ctx = {
    ours: target.ours,
    client: env.client.has(target.ours),
    shape,
    inline,
    annotates,
    aliases,
  };
  const [normalisedBase, normalisedOurs] = await Promise.all([
    biomeLintFix(
      normaliseBase(baseCode, target.base, ctx),
      target.ours,
      env.root,
    ).then((fixed) => biomeFormat(fixed, target.ours, env.root)),
    biomeFormat(normaliseOurs(oursCode, target.ours), target.ours, env.root),
  ]);
  assertNoDuplicateAttributes(normalisedBase, target.base);
  const ops = diffLines(toLines(normalisedBase), toLines(normalisedOurs));
  const text = measure(ops);

  const namedBase = await biomeTailwindNames(baseCode, target.ours, env.root);
  const base = structureOf(namedBase, target.base);
  const ours = structureOf(oursCode, target.ours);
  const held = env.rule.files.has(target.ours);
  const exceptions = env.rule.exceptions[target.ours] ?? [];
  const structure = compareStructure(
    base,
    ours,
    held
      ? {
          rule: SIZE_RAMP,
          base: structureOf(namedBase, target.base, (toks) =>
            collapseSizeRamp(toks, exceptions),
          ),
        }
      : undefined,
  );
  const c = counts(structure);
  const exportsDiff = nonEmpty(structure.exports);
  const typesDiff = nonEmpty(structure.types);
  const record: DivergenceRecord = {
    id: target.id,
    source: target.source,
    base: target.base,
    ours: target.ours,
    disposition: target.disposition,
    ...(target.reapply.length ? { reapply: [...target.reapply] } : {}),
    shape,
    ...(held ? { rules: [SIZE_RAMP] } : {}),
    summary: {
      unexplained: c.unexplained,
      explained: c.explained,
      exports: c.exports,
      moved: c.moved,
      text: `+${text.added} -${text.removed}`,
    },
    ...(exportsDiff ? { exports: exportsDiff } : {}),
    ...(typesDiff ? { types: typesDiff } : {}),
    ...(c.moved ? { moved: structure.moved } : {}),
    ...(Object.keys(structure.slots).length ? { slots: structure.slots } : {}),
    text,
  };
  return { target, normalisedBase, normalisedOurs, ops, structure, record };
}
