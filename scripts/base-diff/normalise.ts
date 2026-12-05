/**
 * The normaliser: a deterministic codemod that moves a vendored base file toward house
 * shape, so the diff against our file shows divergence rather than convention. Every step
 * is a parse → find nodes → replace their spans pass; the result is then formatted and
 * import-organised by Biome with the repository's own configuration (see `biome.ts`),
 * which is also applied to our side so both are in the same form.
 *
 * Only the BASE is rewritten toward house conventions. Our file goes through the shared
 * steps alone (comment stripping, Biome), which are no-ops on code that already passes
 * `pnpm lint`.
 *
 * Two shapes of "house":
 *  - `house`     — the component files written as the house triple: plain `function X`,
 *                  one trailing `export { … }` block, no isolated-declaration annotations.
 *  - `wholesale` — files taken wholesale "with imports rewritten" (the chat kit, composer
 *                  and the vendored libs/hooks), which keep upstream's inline
 *                  `export function` and explicit return types. Only the import-path,
 *                  directive and `cva` steps apply to them.
 * The shape is read off our file (`oursShape`), so a file that is converted later is
 * compared in its new shape without anyone editing a list.
 */
import { dirname, posix } from "node:path";
import {
  applyEdits,
  children,
  type Edit,
  parseSource,
  referencedNames,
  span,
  type t,
  text,
  walk,
} from "./ast.js";
import { registryImportTarget, SRC } from "./targets.js";

export type Shape = "house" | "wholesale";

const TS_EXT = /\.tsx?$/;
const JS_EXT = /\.[cm]?js$/;

export interface NormaliseContext {
  /** Repo-relative path of our file: import paths are made relative to it. */
  readonly ours: string;
  /** Whether `use-client.json` puts our file in its `client` list. */
  readonly client: boolean;
  readonly shape: Shape;
  /** Value exports our file declares inline (`export const SIDEBAR_WIDTH`): in a `house`
   *  file they keep their inline `export` and annotation instead of being hoisted. */
  readonly inline: ReadonlySet<string>;
  /** Our file writes component return types (`): ReactElement`), so upstream's are kept. */
  readonly annotates: boolean;
  /** Our local name for each named import, keyed `<source>\0<imported name>`. */
  readonly aliases: ReadonlyMap<string, string>;
}

export interface OursShape {
  readonly shape: Shape;
  readonly inline: Set<string>;
  readonly annotates: boolean;
  readonly aliases: Map<string, string>;
}

const aliasKey = (source: string, imported: string): string =>
  `${source}\0${imported}`;

function importedName(s: t.ImportSpecifier): string {
  return s.imported.type === "Identifier" ? s.imported.name : s.imported.value;
}

/**
 * Read the export convention off our file: `house` when it has a local `export { … }`
 * block or no inline value export at all, `wholesale` when every value export is inline.
 */
export function oursShape(oursCode: string, file: string): OursShape {
  const ast = parseSource(oursCode, file);
  const inline = new Set<string>();
  let block = false;
  for (const stmt of ast.program.body) {
    if (stmt.type !== "ExportNamedDeclaration") continue;
    const d = stmt.declaration;
    if (!d) {
      if (!stmt.source && stmt.exportKind !== "type") block = true;
      continue;
    }
    if (d.type === "VariableDeclaration") {
      for (const v of d.declarations)
        if (v.id.type === "Identifier") inline.add(v.id.name);
    } else if (
      (d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") &&
      d.id
    )
      inline.add(d.id.name);
  }
  let annotates = false;
  walk(ast.program, (node) => {
    if (
      (node.type === "FunctionDeclaration" ||
        node.type === "FunctionExpression" ||
        node.type === "ArrowFunctionExpression") &&
      node.returnType?.type === "TSTypeAnnotation" &&
      isElementReturn(oursCode, node.returnType.typeAnnotation)
    )
      annotates = true;
    return annotates ? false : undefined;
  });
  const aliases = new Map<string, string>();
  for (const stmt of ast.program.body)
    if (stmt.type === "ImportDeclaration")
      for (const s of stmt.specifiers)
        if (s.type === "ImportSpecifier")
          aliases.set(
            aliasKey(stmt.source.value, importedName(s)),
            s.local.name,
          );
  return {
    shape: block || inline.size === 0 ? "house" : "wholesale",
    inline,
    annotates,
    aliases,
  };
}

/** Is `node`, under `parent`, a reference to a binding (rather than a property name)? */
function isReference(node: t.Node, parent: t.Node | null): boolean {
  if (!parent) return true;
  switch (parent.type) {
    case "MemberExpression":
    case "OptionalMemberExpression":
      return parent.object === node || parent.computed;
    case "JSXMemberExpression":
      return parent.object === node;
    case "TSQualifiedName":
      return parent.left === node;
    case "ObjectProperty":
      return parent.value === node || parent.computed;
    case "ObjectMethod":
    case "ClassMethod":
    case "ClassProperty":
    case "TSPropertySignature":
    case "TSMethodSignature":
      return (
        Boolean(parent.computed) && (parent as { key: t.Node }).key === node
      );
    case "JSXAttribute":
      return parent.value === node;
    case "ImportSpecifier":
    case "ImportDefaultSpecifier":
    case "ImportNamespaceSpecifier":
    case "ExportSpecifier":
      return false;
    default:
      return true;
  }
}

/**
 * Give each named import the local name our file gives the same import:
 * `import { Separator as SeparatorPrimitive }` becomes `… as BaseUISeparator` with every
 * reference renamed, because the house reserves `<Part>Primitive` for its own unstyled
 * part. A rename is skipped when the new name is already bound in the base.
 */
export function alignImportAliases(
  code: string,
  file: string,
  ctx: Pick<NormaliseContext, "aliases">,
): string {
  const ast = parseSource(code, file);
  const bound = new Set<string>();
  walk(ast.program, (node) => {
    if (node.type === "Identifier" || node.type === "JSXIdentifier")
      bound.add(node.name);
    return;
  });
  const renames = new Map<string, string>();
  const edits: Edit[] = [];
  for (const stmt of ast.program.body) {
    if (stmt.type !== "ImportDeclaration") continue;
    for (const s of stmt.specifiers) {
      if (s.type !== "ImportSpecifier") continue;
      const want = ctx.aliases.get(
        aliasKey(stmt.source.value, importedName(s)),
      );
      if (!want || want === s.local.name || bound.has(want)) continue;
      renames.set(s.local.name, want);
      const imported = importedName(s);
      edits.push({
        ...span(s),
        text: `${s.importKind === "type" ? "type " : ""}${imported === want ? want : `${imported} as ${want}`}`,
      });
    }
  }
  if (renames.size === 0) return code;
  walk(ast.program, (node, parent) => {
    if (node.type === "ImportDeclaration") return false;
    if (
      node.type === "ExportSpecifier" &&
      node.local.type === "Identifier" &&
      renames.has(node.local.name)
    ) {
      const exported =
        node.exported.type === "Identifier"
          ? node.exported.name
          : node.exported.value;
      edits.push({
        ...span(node),
        text: `${renames.get(node.local.name)} as ${exported}`,
      });
      return false;
    }
    if (
      parent?.type === "ObjectProperty" &&
      parent.shorthand &&
      node.type === "Identifier" &&
      parent.value === node &&
      renames.has(node.name)
    ) {
      edits.push({
        ...span(parent),
        text: `${node.name}: ${renames.get(node.name)}`,
      });
      return false;
    }
    if (
      (node.type === "Identifier" || node.type === "JSXIdentifier") &&
      renames.has(node.name) &&
      isReference(node, parent)
    ) {
      const { start } = span(node);
      edits.push({
        start,
        end: start + node.name.length,
        text: renames.get(node.name) as string,
      });
    }
    return;
  });
  return applyEdits(code, edits);
}

// ---------------------------------------------------------------------------------------
// Shared steps (both sides)

/**
 * Drop every comment. Comments carry our provenance headers and rationale, which are
 * documentation, not divergence; keeping them would put every header into every diff.
 * A JSX comment's empty `{}` container goes with it.
 */
export function stripComments(code: string, file: string): string {
  const ast = parseSource(code, file);
  const containers: Edit[] = [];
  walk(ast.program, (node) => {
    if (
      node.type === "JSXExpressionContainer" &&
      node.expression.type === "JSXEmptyExpression"
    ) {
      containers.push({ ...span(node), text: "" });
      return false;
    }
    return;
  });
  const first = applyEdits(code, containers);
  const ast2 = parseSource(first, file);
  const edits: Edit[] = [];
  for (const c of ast2.comments ?? []) {
    const { start, end } = span(c as unknown as t.Node);
    const lineStart = first.lastIndexOf("\n", start - 1) + 1;
    const nl = first.indexOf("\n", end);
    const lineEnd = nl === -1 ? first.length : nl;
    const before = first.slice(lineStart, start);
    const after = first.slice(end, lineEnd);
    if (before.trim() === "" && after.trim() === "")
      edits.push({
        start: lineStart,
        end: nl === -1 ? lineEnd : lineEnd + 1,
        text: "",
      });
    else {
      const pad = before.length - before.trimEnd().length;
      edits.push({ start: start - pad, end, text: "" });
    }
  }
  return applyEdits(first, merge(edits));
}

/** Coalesce touching/overlapping deletions (two comments on one line). */
function merge(edits: Edit[]): Edit[] {
  const sorted = [...edits].sort((a, b) => a.start - b.start);
  const out: Edit[] = [];
  for (const e of sorted) {
    const last = out.at(-1);
    if (last && e.start <= last.end) last.end = Math.max(last.end, e.end);
    else out.push({ ...e });
  }
  return out;
}

// ---------------------------------------------------------------------------------------
// Base-only steps

function relativeImport(fromFile: string, toSrcPath: string): string {
  const to = `${SRC}/${toSrcPath}`.replace(TS_EXT, ".js");
  let rel = posix.relative(dirname(fromFile), to);
  if (!rel.startsWith(".")) rel = `./${rel}`;
  return rel;
}

/**
 * Registry import specifiers → this package's relative ESM paths
 * (`@/registry/default/ui/x` → `../x/index.js`, `…/lib/utils` and shadcn's `cn` →
 * `../../utils.js`, hooks/libs → their COSS_LIBS destination), sibling imports inside a
 * kit gain `.js`, and `class-variance-authority` → `cva`.
 */
export function rewriteImports(
  code: string,
  file: string,
  ctx: Pick<NormaliseContext, "ours">,
): string {
  const ast = parseSource(code, file);
  const edits: Edit[] = [];
  for (const stmt of ast.program.body) {
    if (
      stmt.type !== "ImportDeclaration" &&
      stmt.type !== "ExportAllDeclaration" &&
      !(stmt.type === "ExportNamedDeclaration" && stmt.source)
    )
      continue;
    const source = stmt.source as t.StringLiteral;
    const spec = source.value;
    let next: string | null = null;
    if (spec === "class-variance-authority") next = "cva";
    else if (spec.startsWith("./") || spec.startsWith("../")) {
      if (!JS_EXT.test(spec)) next = `${spec}.js`;
    } else {
      const target = registryImportTarget(spec);
      if (target) next = relativeImport(ctx.ours, target);
    }
    if (next !== null && next !== spec)
      edits.push({ ...span(source), text: JSON.stringify(next) });
  }
  return applyEdits(code, edits);
}

/** Set the `"use client"` directive to what `use-client.json` decides for our file. */
export function setUseClient(
  code: string,
  file: string,
  client: boolean,
): string {
  const ast = parseSource(code, file);
  const directive = ast.program.directives.find(
    (d) => d.value.value === "use client",
  );
  if (client && !directive) return `"use client";\n\n${code}`;
  if (!client && directive) {
    const { start, end } = span(directive);
    return applyEdits(code, [{ start, end, text: "" }]);
  }
  return code;
}

/**
 * `cva(base, { variants, … })` (class-variance-authority) → `cva({ base, variants, … })`
 * (the `cva` 1.x object form the house uses).
 */
export function cvaObjectSyntax(code: string, file: string): string {
  const ast = parseSource(code, file);
  const edits: Edit[] = [];
  walk(ast.program, (node) => {
    if (
      node.type !== "CallExpression" ||
      node.callee.type !== "Identifier" ||
      node.callee.name !== "cva"
    )
      return;
    const [first, second, ...rest] = node.arguments;
    if (!first || rest.length > 0) return;
    if (first.type === "ObjectExpression" && !second) return;
    const parts = [`base: ${text(code, first)}`];
    if (second?.type === "ObjectExpression") {
      for (const p of second.properties) parts.push(text(code, p));
    } else if (second) parts.push(`...${text(code, second)}`);
    const args = node.arguments;
    edits.push({
      start: span(args[0] as t.Node).start,
      end: span(args.at(-1) as t.Node).end,
      text: `{ ${parts.join(", ")} }`,
    });
    return false;
  });
  return applyEdits(code, edits);
}

/** `import type React from "react"` → `import type * as React from "react"` (and the value form). */
export function reactNamespaceImport(code: string, file: string): string {
  const ast = parseSource(code, file);
  const edits: Edit[] = [];
  for (const stmt of ast.program.body) {
    if (stmt.type !== "ImportDeclaration" || stmt.source.value !== "react")
      continue;
    const [only, ...more] = stmt.specifiers;
    if (!only || more.length > 0 || only.type !== "ImportDefaultSpecifier")
      continue;
    const kw = stmt.importKind === "type" ? "import type" : "import";
    edits.push({
      ...span(stmt),
      text: `${kw} * as ${only.local.name} from "react";`,
    });
  }
  return applyEdits(code, edits);
}

const ELEMENT_TYPES = new Set([
  "React.ReactElement",
  "ReactElement",
  "React.JSX.Element",
  "JSX.Element",
]);

function typeName(code: string, type: t.TSType): string | null {
  if (type.type === "TSTypeReference" && !type.typeParameters)
    return text(code, type.typeName);
  return null;
}

/** A component return annotation: an element type, optionally `| null`. */
function isElementReturn(code: string, type: t.TSType): boolean {
  if (type.type === "TSUnionType")
    return type.types.every(
      (m) => m.type === "TSNullKeyword" || isElementReturn(code, m),
    );
  const name = typeName(code, type);
  return name !== null && ELEMENT_TYPES.has(name);
}

/**
 * Drop the annotations upstream writes for `isolatedDeclarations` and the house does not:
 * `: React.ReactElement` on every component, any return type on an exported top-level
 * function, and the type on an exported top-level `const` (`export const Dialog: typeof
 * DialogPrimitive.Root = …`).
 */
export function dropDeclarationTypes(
  code: string,
  file: string,
  ctx: Pick<NormaliseContext, "inline"> = { inline: new Set() },
): string {
  const ast = parseSource(code, file);
  const edits: Edit[] = [];
  const exported = new Set<t.Node>();
  for (const stmt of ast.program.body) {
    if (stmt.type !== "ExportNamedDeclaration" || !stmt.declaration) continue;
    const d = stmt.declaration;
    if (d.type === "FunctionDeclaration" && !ctx.inline.has(d.id?.name ?? ""))
      exported.add(d);
    if (d.type === "VariableDeclaration")
      for (const decl of d.declarations)
        if (
          decl.init &&
          decl.id.type === "Identifier" &&
          decl.id.typeAnnotation &&
          !ctx.inline.has(decl.id.name)
        )
          edits.push({ ...span(decl.id.typeAnnotation), text: "" });
  }
  walk(ast.program, (node) => {
    if (
      node.type !== "FunctionDeclaration" &&
      node.type !== "FunctionExpression" &&
      node.type !== "ArrowFunctionExpression"
    )
      return;
    const rt = node.returnType;
    if (rt?.type !== "TSTypeAnnotation") return;
    if (exported.has(node) || isElementReturn(code, rt.typeAnnotation))
      edits.push({ ...span(rt), text: "" });
    return;
  });
  return applyEdits(code, edits);
}

/**
 * `export function X` / `export const X` → plain declarations, and every local value
 * export (including an existing `export { … }`) collected into one trailing
 * `export { … }` block. Type and interface exports stay inline, as in house files.
 */
export function hoistExports(
  code: string,
  file: string,
  ctx: Pick<NormaliseContext, "inline"> = { inline: new Set() },
): string {
  const ast = parseSource(code, file);
  const edits: Edit[] = [];
  const names: string[] = [];
  for (const stmt of ast.program.body) {
    if (stmt.type !== "ExportNamedDeclaration" || stmt.source) continue;
    const d = stmt.declaration;
    if (d) {
      if (
        d.type !== "FunctionDeclaration" &&
        d.type !== "VariableDeclaration" &&
        d.type !== "ClassDeclaration"
      )
        continue;
      const declared =
        d.type === "VariableDeclaration"
          ? d.declarations.flatMap((x) =>
              x.id.type === "Identifier" ? [x.id.name] : [],
            )
          : d.id
            ? [d.id.name]
            : [];
      if (declared.length > 0 && declared.every((n) => ctx.inline.has(n)))
        continue;
      names.push(...declared);
      edits.push({ start: span(stmt).start, end: span(d).start, text: "" });
      continue;
    }
    if (stmt.exportKind === "type") continue;
    for (const s of stmt.specifiers) names.push(text(code, s));
    edits.push({ ...span(stmt), text: "" });
  }
  if (names.length === 0) return code;
  const unique = [...new Set(names)];
  const out = applyEdits(code, edits);
  return `${out.trimEnd()}\n\nexport { ${unique.join(", ")} };\n`;
}

/**
 * Remove import specifiers nothing references any more (the `React` / `ReactElement`
 * bindings the annotation step leaves behind), and an import left with none.
 */
export function pruneUnusedImports(code: string, file: string): string {
  const ast = parseSource(code, file);
  const used = new Set<string>();
  for (const stmt of ast.program.body) {
    if (stmt.type === "ImportDeclaration") continue;
    for (const n of referencedNames(stmt)) used.add(n);
  }
  const edits: Edit[] = [];
  for (const stmt of ast.program.body) {
    if (stmt.type !== "ImportDeclaration" || stmt.specifiers.length === 0)
      continue;
    const keep = stmt.specifiers.filter((s) => used.has(s.local.name));
    if (keep.length === stmt.specifiers.length) continue;
    if (keep.length === 0) {
      edits.push({ ...span(stmt), text: "" });
      continue;
    }
    const named = keep.filter((s) => s.type === "ImportSpecifier");
    const head = keep.filter((s) => s.type !== "ImportSpecifier");
    const parts = head.map((s) => text(code, s));
    if (named.length > 0)
      parts.push(`{ ${named.map((s) => text(code, s)).join(", ")} }`);
    const kw = stmt.importKind === "type" ? "import type" : "import";
    edits.push({
      ...span(stmt),
      text: `${kw} ${parts.join(", ")} from ${text(code, stmt.source)};`,
    });
  }
  return applyEdits(code, edits);
}

export interface Step {
  readonly name: string;
  readonly shapes: readonly Shape[];
  readonly run: (code: string, file: string, ctx: NormaliseContext) => string;
}

/** The base-side steps, in order. Each one parses afresh, so they never share offsets. */
export const BASE_STEPS: readonly Step[] = [
  {
    name: "strip-comments",
    shapes: ["house", "wholesale"],
    run: stripComments,
  },
  {
    name: "rewrite-imports",
    shapes: ["house", "wholesale"],
    run: rewriteImports,
  },
  {
    name: "use-client",
    shapes: ["house", "wholesale"],
    run: (c, f, x) => setUseClient(c, f, x.client),
  },
  { name: "cva-object", shapes: ["house", "wholesale"], run: cvaObjectSyntax },
  {
    name: "react-namespace",
    shapes: ["house", "wholesale"],
    run: reactNamespaceImport,
  },
  {
    name: "drop-declaration-types",
    shapes: ["house"],
    run: (c, f, x) => (x.annotates ? c : dropDeclarationTypes(c, f, x)),
  },
  { name: "hoist-exports", shapes: ["house"], run: hoistExports },
  { name: "prune-imports", shapes: ["house"], run: pruneUnusedImports },
  {
    name: "align-import-aliases",
    shapes: ["house", "wholesale"],
    run: alignImportAliases,
  },
  {
    name: "sort-jsx-attributes",
    shapes: ["house", "wholesale"],
    run: sortJsxAttributes,
  },
];

const DIGITS = /^\d+/;

/**
 * Biome's natural order for attribute names: case-insensitive, digit runs compared as
 * numbers, and on a tie the uppercase spelling first (`A` < `a` < `a2` < `a10` < `B`).
 */
export function naturalCompare(a: string, b: string): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  let i = 0;
  let j = 0;
  while (i < x.length && j < y.length) {
    const dx = DIGITS.exec(x.slice(i))?.[0];
    const dy = DIGITS.exec(y.slice(j))?.[0];
    if (dx !== undefined && dy !== undefined) {
      const d = Number(dx) - Number(dy);
      if (d !== 0) return d;
      i += dx.length;
      j += dy.length;
      continue;
    }
    if (x[i] !== y[j]) return x[i] < y[j] ? -1 : 1;
    i += 1;
    j += 1;
  }
  if (x.length - i !== y.length - j) return x.length - i - (y.length - j);
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Sort JSX attributes the way Biome's `useSortedAttributes` assist does, within each run
 * between spreads. Biome would do it anyway; doing it here first works around a Biome
 * 2.5 defect: when an element with unsorted attributes holds, in one attribute's value,
 * another element whose attributes it also sorts, the assist writes that attribute twice
 * and drops a neighbour (`.coss-base/chat/chat-message-bubble.tsx` lost `variant=`).
 * Innermost elements first, one nesting level per pass, so no two edits overlap.
 */
export function sortJsxAttributes(code: string, file: string): string {
  if (!file.endsWith(".tsx")) return code;
  let out = code;
  for (;;) {
    const runs: t.JSXAttribute[][] = [];
    walk(parseSource(out, file), (node) => {
      if (node.type !== "JSXOpeningElement") return;
      let run: t.JSXAttribute[] = [];
      for (const attr of [...node.attributes, null]) {
        if (attr?.type === "JSXAttribute") {
          run.push(attr);
          continue;
        }
        if (run.length > 1) runs.push(run);
        run = [];
      }
    });
    const name = (a: t.JSXAttribute) =>
      a.name.type === "JSXNamespacedName"
        ? `${a.name.namespace.name}:${a.name.name.name}`
        : a.name.name;
    const unsorted = runs.filter((run) =>
      run.some(
        (a, k) => k > 0 && naturalCompare(name(run[k - 1]), name(a)) > 0,
      ),
    );
    // Innermost: a run with no other unsorted run inside its span.
    const inner = unsorted.filter(
      (run) =>
        !unsorted.some(
          (other) =>
            other !== run &&
            span(other[0]).start >= span(run[0]).start &&
            span(other.at(-1) as t.JSXAttribute).end <=
              span(run.at(-1) as t.JSXAttribute).end,
        ),
    );
    if (inner.length === 0) return out;
    const edits: Edit[] = inner.map((run) => ({
      start: span(run[0]).start,
      end: span(run.at(-1) as t.JSXAttribute).end,
      text: [...run]
        .sort((a, b) => naturalCompare(name(a), name(b)))
        .map((a) => text(out, a))
        .join(" "),
    }));
    out = applyEdits(out, edits);
  }
}

/** The structural steps of the base side, before Biome. */
export function normaliseBase(
  code: string,
  file: string,
  ctx: NormaliseContext,
): string {
  let out = code;
  for (const step of BASE_STEPS)
    if (step.shapes.includes(ctx.shape)) out = step.run(out, file, ctx);
  return out;
}

/** Our side before Biome: comments only. */
export function normaliseOurs(code: string, file: string): string {
  return stripComments(code, file);
}

export { children };
