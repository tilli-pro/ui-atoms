/**
 * The structural half of base-diff: what a file exports, and which class tokens it puts
 * on which `data-slot`. It is computed from each side's own source, so it does not care
 * how the classes are arranged — inline in `cn(…)` (the base), in a `cva` behind a
 * `<Part>Primitive` that carries the slot (the house triple), in a string constant
 * interpolated into a template, or in a record indexed by a prop.
 *
 * How a class reaches a slot:
 *  - a JSX element with a literal `data-slot`, or an object literal with a `data-slot`
 *    property (the `useRender` defaults object), owns its `className`;
 *  - an element whose tag is a component of this file follows that component's props:
 *    `className` (or `inputClassName`, `thumbClassName`, …) lands on the slot the
 *    component applies that prop to, directly, through `{...props}`, or through a
 *    further local component. That is how the styled `<Part>` of a house triple lands
 *    on the slot its `<PartPrimitive>` renders;
 *  - any other element files its classes under the nearest enclosing slot, as
 *    `<slot> > <tag>`, or under `@<Component> > <tag>` when no slot encloses it. A tag
 *    imported under an alias is named by what it imports (`Toast.Content` whether the
 *    file calls the binding `Toast` or `BaseUIToast`).
 *
 * Class expressions are evaluated: string and template literals, identifiers bound to
 * constants of this file, `cn`/`clsx`/`cx`/`twMerge`/`twJoin` calls, calls of a `cva`
 * definition in either syntax (positional `cva(base, config)` or `cva({ base, … })`),
 * conditionals, `&&`/`||`/`??`, arrays, clsx objects and record lookups. A value
 * imported from another module is NOT expanded: it becomes one reference token,
 * `{components/button#buttonVariants()}`, so a component's record holds only its own
 * classes and a divergence in a shared module is counted once, in that module's record.
 *
 * Each token keeps the condition it was found under (`size=sm`,
 * `orientation=horizontal,variant=outline`; `?` when the test is not a simple
 * comparison) so differences can be reported per variant where both sides derive the
 * same condition.
 */
import { parseSource, type t, walk } from "./ast.js";

/** condition label → tokens. The empty label is "unconditional". */
export type Classes = Map<string, Set<string>>;

export interface Structure {
  /** Exported value names (functions, consts, re-exported bindings). */
  readonly exports: string[];
  /** Exported type-only names (interfaces, type aliases, `export type { … }`). */
  readonly types: string[];
  readonly slots: Map<string, Classes>;
}

export interface ExtractOptions {
  /** Path of the file, for the parser (`.tsx` enables JSX). */
  readonly path: string;
  readonly code: string;
  /** A side-independent name for an imported module (`components/button`), so the same
   *  import reads the same on both sides. Defaults to the specifier. */
  readonly moduleId?: (spec: string) => string;
  /** Applied to the tokens of every string literal / template (the size-ramp rule). */
  readonly transform?: (tokens: string[]) => string[];
}

type Group = { cond: readonly string[]; tokens: string[] };
type Scope = ReadonlyMap<string, t.Expression>;

const CLASS_HELPERS = new Set(["cn", "clsx", "cx", "twMerge", "twJoin"]);

const WHITESPACE = /\s+/;
const NEGATION = /^!/;
/** Unreferenced top-level constants are reported only when their name says "class". */
const CLASS_NAME = /class/i;

function unwrap(node: t.Node): t.Node {
  let n = node;
  while (
    n.type === "TSAsExpression" ||
    n.type === "TSSatisfiesExpression" ||
    n.type === "TSNonNullExpression" ||
    n.type === "ParenthesizedExpression" ||
    n.type === "TSTypeAssertion"
  )
    n = n.expression;
  return n;
}

function splitTokens(s: string): string[] {
  return s.split(WHITESPACE).filter(Boolean);
}

/** `[pos, neg]` condition atoms for a test expression. */
function atoms(test: t.Node): [string, string] {
  const n = unwrap(test);
  const nameOf = (x: t.Node): string | null => {
    const u = unwrap(x);
    if (u.type === "Identifier") return u.name;
    if (u.type === "MemberExpression" && !u.computed)
      return u.property.type === "Identifier" ? u.property.name : null;
    return null;
  };
  const litOf = (x: t.Node): string | null => {
    const u = unwrap(x);
    if (u.type === "StringLiteral") return u.value;
    if (u.type === "NumericLiteral" || u.type === "BooleanLiteral")
      return String(u.value);
    return null;
  };
  if (
    n.type === "BinaryExpression" &&
    ["===", "==", "!==", "!="].includes(n.operator)
  ) {
    const l = n.left as t.Node;
    const name = nameOf(l) ?? nameOf(n.right);
    const lit = litOf(n.right) ?? litOf(l);
    if (name !== null && lit !== null) {
      const eq = `${name}=${lit}`;
      const ne = `${name}!=${lit}`;
      return n.operator.startsWith("!") ? [ne, eq] : [eq, ne];
    }
  }
  if (n.type === "UnaryExpression" && n.operator === "!") {
    const [p, q] = atoms(n.argument);
    return [q, p];
  }
  const name = nameOf(n);
  if (name !== null) return [name, `!${name}`];
  return ["?", "?"];
}

function withAtom(cond: readonly string[], atom: string): string[] {
  return cond.includes(atom) ? [...cond] : [...cond, atom];
}

export function condLabel(cond: readonly string[]): string {
  return [...new Set(cond)].sort().join(",");
}

function propKey(p: t.ObjectProperty | t.ObjectMethod): string | null {
  if (p.computed) return p.key.type === "StringLiteral" ? p.key.value : null;
  if (p.key.type === "Identifier") return p.key.name;
  if (p.key.type === "StringLiteral") return p.key.value;
  if (p.key.type === "NumericLiteral") return String(p.key.value);
  return null;
}

function objectProps(node: t.ObjectExpression): [string, t.Expression][] {
  const out: [string, t.Expression][] = [];
  for (const p of node.properties)
    if (p.type === "ObjectProperty") {
      const k = propKey(p);
      if (k !== null) out.push([k, p.value as t.Expression]);
    }
  return out;
}

/** The variants a cva call pins to a literal: `v({ size, direction: "up" })` → direction=up. */
function fixedVariants(arg: t.Node | undefined): Map<string, string> {
  const out = new Map<string, string>();
  const a = arg ? unwrap(arg) : null;
  if (a?.type !== "ObjectExpression") return out;
  for (const [k, v] of objectProps(a)) {
    const u = unwrap(v);
    if (u.type === "StringLiteral") out.set(k, u.value);
    else if (u.type === "BooleanLiteral" || u.type === "NumericLiteral")
      out.set(k, String(u.value));
  }
  return out;
}

function functionOf(init: t.Node): t.Function | null {
  const n = unwrap(init);
  if (n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression")
    return n;
  if (n.type === "CallExpression")
    for (const a of n.arguments) {
      const f = functionOf(a);
      if (f) return f;
    }
  return null;
}

function literalSlot(value: t.Node | null | undefined): string | null {
  if (!value) return null;
  let v = unwrap(value);
  if (v.type === "JSXExpressionContainer") v = unwrap(v.expression);
  if (v.type === "StringLiteral") return v.value;
  if (v.type === "TemplateLiteral" && v.expressions.length === 0)
    return v.quasis.map((q) => q.value.cooked ?? q.value.raw).join("");
  return null;
}

function attrName(a: t.JSXAttribute): string {
  return a.name.type === "JSXIdentifier"
    ? a.name.name
    : `${a.name.namespace.name}:${a.name.name.name}`;
}

function slotAttr(el: t.JSXOpeningElement): string | null {
  const a = el.attributes.find(
    (x): x is t.JSXAttribute =>
      x.type === "JSXAttribute" && attrName(x) === "data-slot",
  );
  return literalSlot(a?.value);
}

const isClassProp = (name: string): boolean =>
  name === "className" || name.endsWith("ClassName");

/** How a component's parameters bind its props. */
interface Params {
  /** local binding name → prop name */
  readonly locals: Map<string, string>;
  /** the rest binding (`...props`), or the whole-props identifier */
  readonly rest: string | null;
  readonly whole: boolean;
}

function paramsOf(fn: t.Function): Params {
  const locals = new Map<string, string>();
  const first = fn.params[0];
  if (!first) return { locals, rest: null, whole: false };
  const p = first.type === "AssignmentPattern" ? first.left : first;
  if (p.type === "Identifier") return { locals, rest: p.name, whole: true };
  if (p.type !== "ObjectPattern") return { locals, rest: null, whole: false };
  let rest: string | null = null;
  for (const prop of p.properties) {
    if (prop.type === "RestElement") {
      if (prop.argument.type === "Identifier") rest = prop.argument.name;
      continue;
    }
    const key = propKey(prop);
    let v = prop.value;
    if (v.type === "AssignmentPattern") v = v.left;
    if (key !== null && v.type === "Identifier") locals.set(v.name, key);
  }
  return { locals, rest, whole: false };
}

class Extractor {
  private readonly ast: t.File;
  private readonly consts = new Map<string, t.Expression>();
  private readonly imports = new Map<
    string,
    { module: string; name: string }
  >();
  private readonly used = new Set<string>();
  private readonly active = new Set<t.Node>();
  private readonly fns = new Map<string, t.Function>();
  private readonly propCache = new Map<string, string[]>();
  private readonly resolving = new Set<string>();
  readonly slots = new Map<string, Classes>();

  constructor(private readonly opts: ExtractOptions) {
    this.ast = parseSource(opts.code, opts.path);
    const moduleId = opts.moduleId ?? ((s: string) => s);
    for (const stmt of this.ast.program.body) {
      const decl =
        stmt.type === "ExportNamedDeclaration" ? stmt.declaration : stmt;
      if (decl?.type === "VariableDeclaration")
        for (const d of decl.declarations)
          if (d.id.type === "Identifier" && d.init)
            this.consts.set(d.id.name, d.init);
      if (stmt.type === "ImportDeclaration")
        for (const s of stmt.specifiers)
          this.imports.set(s.local.name, {
            module: moduleId(stmt.source.value),
            name:
              s.type === "ImportSpecifier"
                ? s.imported.type === "Identifier"
                  ? s.imported.name
                  : s.imported.value
                : s.type === "ImportDefaultSpecifier"
                  ? "default"
                  : "*",
          });
    }
  }

  private tokens(s: string): string[] {
    const toks = splitTokens(s);
    return this.opts.transform ? this.opts.transform(toks) : toks;
  }

  private isCva(node: t.Node): node is t.CallExpression {
    const n = unwrap(node);
    return (
      n.type === "CallExpression" &&
      n.callee.type === "Identifier" &&
      n.callee.name === "cva"
    );
  }

  private ref(local: string, suffix = ""): string | null {
    const imp = this.imports.get(local);
    return imp ? `{${imp.module}#${imp.name}${suffix}}` : null;
  }

  private lookup(name: string, scope: Scope): t.Expression | null {
    const local = scope.get(name);
    if (local) return local;
    const top = this.consts.get(name);
    if (top) {
      this.used.add(name);
      return top;
    }
    return null;
  }

  /** Evaluate a class expression into condition-tagged token groups. */
  evaluate(
    node: t.Node | null | undefined,
    scope: Scope,
    cond: readonly string[],
  ): Group[] {
    if (!node) return [];
    const n = unwrap(node);
    if (this.active.has(n)) return [];
    this.active.add(n);
    try {
      return this.evaluateInner(n, scope, cond);
    } finally {
      this.active.delete(n);
    }
  }

  private evaluateInner(
    n: t.Node,
    scope: Scope,
    cond: readonly string[],
  ): Group[] {
    const ev = (x: t.Node | null | undefined, c = cond) =>
      this.evaluate(x, scope, c);
    switch (n.type) {
      case "StringLiteral":
        return [{ cond, tokens: this.tokens(n.value) }];
      case "JSXExpressionContainer":
        return ev(n.expression);
      case "TemplateLiteral": {
        let s = "";
        const extra: Group[] = [];
        n.quasis.forEach((q, i) => {
          s += q.value.cooked ?? q.value.raw;
          const e = n.expressions[i];
          if (!e) return;
          const groups = ev(e);
          const inline = groups.every(
            (g) => condLabel(g.cond) === condLabel(cond),
          );
          if (inline) s += groups.map((g) => g.tokens.join(" ")).join(" ");
          else extra.push(...groups);
        });
        return [{ cond, tokens: this.tokens(s) }, ...extra];
      }
      case "Identifier": {
        const hit = this.lookup(n.name, scope);
        if (hit) return this.isCva(hit) ? [] : ev(hit);
        const ref = this.ref(n.name);
        return ref ? [{ cond, tokens: [ref] }] : [];
      }
      case "CallExpression": {
        const callee = unwrap(n.callee);
        if (callee.type !== "Identifier") return [];
        if (CLASS_HELPERS.has(callee.name))
          return n.arguments.flatMap((a) => ev(a));
        const hit = this.lookup(callee.name, scope);
        if (hit && this.isCva(hit))
          return this.evaluateCva(
            unwrap(hit) as t.CallExpression,
            cond,
            fixedVariants(n.arguments[0]),
          );
        const ref = this.ref(callee.name, "()");
        return ref ? [{ cond, tokens: [ref] }] : [];
      }
      case "ConditionalExpression": {
        const [pos, neg] = atoms(n.test);
        return [
          ...ev(n.consequent, withAtom(cond, pos)),
          ...ev(n.alternate, withAtom(cond, neg)),
        ];
      }
      case "LogicalExpression":
        if (n.operator === "&&")
          return ev(n.right, withAtom(cond, atoms(n.left)[0]));
        return [...ev(n.left), ...ev(n.right)];
      case "ArrayExpression":
        return n.elements.flatMap((e) => ev(e));
      case "ObjectExpression": {
        const out: Group[] = [];
        for (const p of n.properties) {
          if (p.type !== "ObjectProperty") continue;
          const key = propKey(p);
          if (key !== null)
            out.push({
              cond: withAtom(cond, atoms(p.value)[0]),
              tokens: this.tokens(key),
            });
        }
        return out;
      }
      case "MemberExpression": {
        const obj = unwrap(n.object);
        if (obj.type !== "Identifier") return [];
        const key =
          !n.computed && n.property.type === "Identifier"
            ? n.property.name
            : n.property.type === "StringLiteral"
              ? n.property.value
              : null;
        const keyName = atoms(n.property)[0].replace(NEGATION, "");
        const hit = this.lookup(obj.name, scope);
        if (!hit) {
          const ref = this.ref(obj.name, `[${key ?? "*"}]`);
          return ref
            ? [
                {
                  cond: key === null ? withAtom(cond, `${keyName}=*`) : cond,
                  tokens: [ref],
                },
              ]
            : [];
        }
        const rec = unwrap(hit);
        if (rec.type !== "ObjectExpression") return [];
        const props = objectProps(rec);
        if (key !== null) {
          const v = props.find(([k]) => k === key);
          return v ? ev(v[1]) : [];
        }
        return props.flatMap(([k, v]) =>
          ev(v, withAtom(cond, `${keyName}=${k}`)),
        );
      }
      default:
        return [];
    }
  }

  /** An object literal, directly or through a constant of this file. */
  private objectOf(node: t.Node | null | undefined): t.ObjectExpression | null {
    if (!node) return null;
    const n = unwrap(node);
    if (n.type === "ObjectExpression") return n;
    if (n.type === "Identifier") {
      const hit = this.lookup(n.name, new Map());
      return hit ? this.objectOf(hit) : null;
    }
    return null;
  }

  /**
   * A `cva` definition, in either syntax, as condition-tagged groups. `fixed` holds the
   * variants a call pins to a literal (`v({ direction: "up" })`): only that option, and
   * the compound variants it can match, apply at that call.
   */
  evaluateCva(
    def: t.CallExpression,
    cond: readonly string[],
    fixed: ReadonlyMap<string, string> = new Map(),
  ): Group[] {
    const ev = (x: t.Node | null | undefined, c: readonly string[]) =>
      this.evaluate(x, new Map(), c);
    const [a0, a1] = def.arguments.map(unwrap);
    let base: t.Node | undefined;
    let config: t.ObjectExpression | null = null;
    if (a0?.type === "ObjectExpression" && !a1) {
      config = a0;
      base = objectProps(a0).find(([k]) => k === "base")?.[1];
    } else {
      base = a0;
      config = this.objectOf(a1);
    }
    const out: Group[] = [...ev(base, cond)];
    if (!config) return out;
    for (const [key, value] of objectProps(config)) {
      const v = unwrap(value);
      const variants = key === "variants" ? this.objectOf(v) : null;
      if (variants) {
        for (const [variant, options] of objectProps(variants)) {
          const o = this.objectOf(options);
          if (!o) continue;
          for (const [option, classes] of objectProps(o)) {
            const pinned = fixed.get(variant);
            if (pinned !== undefined && pinned !== option) continue;
            out.push(...ev(classes, withAtom(cond, `${variant}=${option}`)));
          }
        }
      }
      if (key === "compoundVariants" && v.type === "ArrayExpression") {
        for (const el of v.elements) {
          const e = el ? unwrap(el) : null;
          if (e?.type !== "ObjectExpression") continue;
          let c = [...cond];
          const classes: t.Node[] = [];
          for (const [k, val] of objectProps(e)) {
            if (k === "class" || k === "className") {
              classes.push(val);
              continue;
            }
            const u = unwrap(val);
            const lit =
              u.type === "StringLiteral"
                ? u.value
                : u.type === "BooleanLiteral" || u.type === "NumericLiteral"
                  ? String(u.value)
                  : u.type === "ArrayExpression"
                    ? u.elements
                        .map((x) =>
                          x?.type === "StringLiteral" ? x.value : "?",
                        )
                        .join("|")
                    : "?";
            c = withAtom(c, `${k}=${lit}`);
            const pinned = fixed.get(k);
            if (
              pinned !== undefined &&
              lit !== "?" &&
              !lit.split("|").includes(pinned)
            )
              c = ["\0excluded"];
          }
          if (c.includes("\0excluded")) continue;
          for (const cls of classes) out.push(...ev(cls, c));
        }
      }
    }
    return out;
  }

  add(key: string, groups: Group[]): void {
    for (const g of groups) {
      if (g.tokens.length === 0) continue;
      let classes = this.slots.get(key);
      if (!classes) {
        classes = new Map();
        this.slots.set(key, classes);
      }
      const label = condLabel(g.cond);
      let set = classes.get(label);
      if (!set) {
        set = new Set();
        classes.set(label, set);
      }
      for (const tok of g.tokens) set.add(tok);
    }
  }

  /** A JSX tag's name, with an imported binding replaced by what it imports. */
  private tagName(name: t.JSXOpeningElement["name"]): string {
    if (name.type === "JSXIdentifier") {
      const imp = this.imports.get(name.name);
      return imp && imp.name !== "default" && imp.name !== "*"
        ? imp.name
        : name.name;
    }
    if (name.type === "JSXNamespacedName")
      return `${name.namespace.name}:${name.name.name}`;
    return `${this.tagName(name.object as t.JSXOpeningElement["name"])}.${name.property.name}`;
  }

  private localTag(el: t.JSXOpeningElement): string | null {
    return el.name.type === "JSXIdentifier" && this.fns.has(el.name.name)
      ? el.name.name
      : null;
  }

  /**
   * The key local component `fnName` files prop `prop` under: the element (or defaults
   * object) whose class prop reads it — its slot, or `<slot> > <tag>` for an unslotted
   * element inside one — else wherever it spreads the rest of its props, else, for
   * `className`, its one slot.
   */
  propSlots(fnName: string, prop: string): string[] {
    const cacheKey = `${fnName}\0${prop}`;
    const cached = this.propCache.get(cacheKey);
    if (cached) return cached;
    const fn = this.fns.get(fnName);
    if (!fn || this.resolving.has(cacheKey)) return [];
    this.resolving.add(cacheKey);
    const params = paramsOf(fn);
    const destructured = [...params.locals.values()].includes(prop);
    const localFor = [...params.locals].find(([, p]) => p === prop)?.[0];
    const readsProp = (expr: t.Node | null | undefined): boolean => {
      if (!expr) return false;
      let hit = false;
      walk(expr, (n) => {
        if (localFor && n.type === "Identifier" && n.name === localFor)
          hit = true;
        if (
          params.whole &&
          n.type === "MemberExpression" &&
          n.object.type === "Identifier" &&
          n.object.name === params.rest &&
          n.property.type === "Identifier" &&
          n.property.name === prop
        )
          hit = true;
        return hit ? false : undefined;
      });
      return hit;
    };
    const isRest = (n: t.Node): boolean => {
      const u = unwrap(n);
      return u.type === "Identifier" && u.name === params.rest;
    };
    const locals = new Map<string, t.Node>();
    walk(fn.body, (node) => {
      if (
        node.type === "VariableDeclarator" &&
        node.id.type === "Identifier" &&
        node.init
      )
        locals.set(node.id.name, unwrap(node.init));
      return;
    });
    const direct: string[] = [];
    let spread: string[] | null = null;
    const own: string[] = [];
    const scan = (node: t.Node, ancestor: string | null): void => {
      const owner = ancestor ?? `@${fnName}`;
      if (node.type === "CallExpression") {
        // `useRender({ props: mergeProps(defaultProps, props) })`: the rest props land on
        // whatever slot the defaults object carries.
        const callee = unwrap(node.callee);
        const name =
          callee.type === "Identifier"
            ? callee.name
            : callee.type === "MemberExpression" &&
                callee.property.type === "Identifier"
              ? callee.property.name
              : "";
        if (
          name === "mergeProps" &&
          spread === null &&
          !destructured &&
          node.arguments.some(isRest)
        )
          for (const a of node.arguments.map(unwrap)) {
            const obj = a.type === "Identifier" ? locals.get(a.name) : a;
            if (obj?.type !== "ObjectExpression") continue;
            const slot = literalSlot(
              objectProps(obj).find(([k]) => k === "data-slot")?.[1],
            );
            if (slot !== null) {
              spread = [slot];
              break;
            }
          }
      }
      if (node.type === "ObjectExpression") {
        const props = objectProps(node);
        const slot = literalSlot(props.find(([k]) => k === "data-slot")?.[1]);
        const classProps = props.filter(([k]) => isClassProp(k));
        if (slot !== null || classProps.length > 0) {
          const key = slot ?? `${owner} > {}`;
          if (slot !== null) own.push(slot);
          for (const [k, v] of classProps)
            if (readsProp(v))
              direct.push(k === "className" ? key : `${key} {${k}}`);
          if (
            spread === null &&
            !destructured &&
            node.properties.some(
              (p) => p.type === "SpreadElement" && isRest(p.argument),
            )
          )
            spread = [key];
        }
      }
      if (node.type === "JSXElement") {
        const open = node.openingElement;
        const s = slotAttr(open);
        if (s !== null) own.push(s);
        const local = this.localTag(open);
        const classTargets = this.classTargets(open, owner);
        const eff =
          s ?? (local ? (this.propSlots(local, "className")[0] ?? null) : null);
        for (const a of open.attributes) {
          if (a.type === "JSXSpreadAttribute") {
            if (spread === null && !destructured && isRest(a.argument)) {
              const via =
                s === null && local ? this.propSlots(local, prop) : [];
              spread = via.length > 0 ? via : classTargets;
            }
            scan(a.argument, eff ?? ancestor);
            continue;
          }
          const name = attrName(a);
          if (isClassProp(name)) {
            if (readsProp(a.value))
              direct.push(...this.attrTargets(open, name, owner));
            continue;
          }
          if (a.value) scan(a.value, eff ?? ancestor);
        }
        for (const c of node.children) scan(c, eff ?? ancestor);
        return;
      }
      for (const c of childNodes(node)) scan(c, ancestor);
    };
    scan(fn.body, null);
    const unique = [...new Set(own)];
    const result =
      direct.length > 0
        ? [...new Set(direct)]
        : (spread ??
          (prop === "className" && unique.length === 1 ? unique : []));
    this.resolving.delete(cacheKey);
    this.propCache.set(cacheKey, result);
    return result;
  }

  /** The keys an element's `className` is filed under. */
  private classTargets(open: t.JSXOpeningElement, owner: string): string[] {
    const own = slotAttr(open);
    if (own !== null) return [own];
    const local = this.localTag(open);
    const via = local ? this.propSlots(local, "className") : [];
    return via.length > 0 ? via : [`${owner} > ${this.tagName(open.name)}`];
  }

  /** The keys an element's class prop `name` is filed under. */
  private attrTargets(
    open: t.JSXOpeningElement,
    name: string,
    owner: string,
  ): string[] {
    if (name === "className") return this.classTargets(open, owner);
    const local = this.localTag(open);
    const via = local ? this.propSlots(local, name) : [];
    return via.length > 0
      ? via
      : [`${this.classTargets(open, owner)[0]} {${name}}`];
  }

  private visit(
    node: t.Node,
    fnName: string,
    ancestor: string | null,
    scope: Scope,
  ): void {
    const owner = ancestor ?? `@${fnName}`;
    if (node.type === "JSXElement") {
      const open = node.openingElement;
      const own = slotAttr(open);
      const local = this.localTag(open);
      const eff =
        own ?? (local ? (this.propSlots(local, "className")[0] ?? null) : null);
      for (const a of open.attributes) {
        if (a.type === "JSXSpreadAttribute") {
          this.visit(a.argument, fnName, eff ?? ancestor, scope);
          continue;
        }
        const name = attrName(a);
        if (isClassProp(name)) {
          const groups = this.evaluate(a.value, scope, []);
          for (const key of this.attrTargets(open, name, owner))
            this.add(key, groups);
        } else if (a.value) this.visit(a.value, fnName, eff ?? ancestor, scope);
      }
      for (const c of node.children)
        this.visit(c, fnName, eff ?? ancestor, scope);
      return;
    }
    if (node.type === "ObjectExpression") {
      const props = objectProps(node);
      const slot = props.find(([k]) => k === "data-slot");
      const classProps = props.filter(([k]) => isClassProp(k));
      if (slot || classProps.length > 0) {
        const lit = slot ? literalSlot(slot[1]) : null;
        const key = lit ?? `${owner} > {}`;
        for (const [k, v] of classProps)
          this.add(
            k === "className" ? key : `${key} {${k}}`,
            this.evaluate(v, scope, []),
          );
        const skip = new Set<t.Node>([
          ...classProps.map(([, v]) => v),
          ...(slot ? [slot[1]] : []),
        ]);
        for (const p of node.properties)
          if (p.type === "ObjectProperty" && !skip.has(p.value))
            this.visit(p.value, fnName, lit ?? ancestor, scope);
          else if (p.type === "SpreadElement")
            this.visit(p.argument, fnName, lit ?? ancestor, scope);
        return;
      }
    }
    for (const c of childNodes(node)) this.visit(c, fnName, ancestor, scope);
  }

  run(): Structure {
    const fnList: [string, t.Function][] = [];
    for (const stmt of this.ast.program.body) {
      const decl =
        stmt.type === "ExportNamedDeclaration" ||
        stmt.type === "ExportDefaultDeclaration"
          ? stmt.declaration
          : stmt;
      if (decl?.type === "FunctionDeclaration" && decl.id)
        fnList.push([decl.id.name, decl]);
      if (decl?.type === "VariableDeclaration")
        for (const d of decl.declarations) {
          if (d.id.type !== "Identifier" || !d.init) continue;
          const f = functionOf(d.init);
          if (f) fnList.push([d.id.name, f]);
        }
    }
    for (const [name, f] of fnList) this.fns.set(name, f);
    for (const [name, f] of fnList) {
      const scope = new Map<string, t.Expression>();
      walk(f.body, (node) => {
        if (
          node.type === "VariableDeclarator" &&
          node.id.type === "Identifier" &&
          node.init &&
          !scope.has(node.id.name)
        )
          scope.set(node.id.name, node.init);
        return;
      });
      this.visit(f.body, name, null, scope);
    }
    for (const [name, init] of this.consts) {
      if (this.used.has(name)) continue;
      const cva = this.isCva(init);
      if (!(cva || CLASS_NAME.test(name))) continue;
      const record = unwrap(init);
      this.add(
        `const ${name}`,
        cva
          ? this.evaluateCva(record as t.CallExpression, [])
          : record.type === "ObjectExpression"
            ? objectProps(record).flatMap(([k, v]) =>
                this.evaluate(v, new Map(), [`key=${k}`]),
              )
            : this.evaluate(init, new Map(), []),
      );
    }
    return { ...exportsOf(this.ast), slots: this.slots };
  }
}

function childNodes(node: t.Node): t.Node[] {
  const out: t.Node[] = [];
  walk(node, (n) => {
    if (n === node) return;
    out.push(n);
    return false;
  });
  return out;
}

const byCodeUnit = (a: string, b: string): number =>
  a < b ? -1 : a > b ? 1 : 0;

export function exportsOf(ast: t.File): { exports: string[]; types: string[] } {
  const values = new Set<string>();
  const types = new Set<string>();
  for (const stmt of ast.program.body) {
    if (stmt.type === "ExportDefaultDeclaration") values.add("default");
    if (stmt.type === "ExportAllDeclaration")
      (stmt.exportKind === "type" ? types : values).add(
        `* from ${stmt.source.value}`,
      );
    if (stmt.type !== "ExportNamedDeclaration") continue;
    const d = stmt.declaration;
    if (d) {
      if (d.type === "VariableDeclaration") {
        for (const v of d.declarations)
          if (v.id.type === "Identifier") values.add(v.id.name);
      } else if (
        d.type === "FunctionDeclaration" ||
        d.type === "ClassDeclaration" ||
        d.type === "TSEnumDeclaration"
      ) {
        if (d.id) values.add(d.id.name);
      } else if (
        d.type === "TSInterfaceDeclaration" ||
        d.type === "TSTypeAliasDeclaration"
      )
        types.add(d.id.name);
      continue;
    }
    for (const s of stmt.specifiers) {
      const name =
        s.exported.type === "Identifier" ? s.exported.name : s.exported.value;
      const isType =
        stmt.exportKind === "type" ||
        (s.type === "ExportSpecifier" && s.exportKind === "type");
      (isType ? types : values).add(name);
    }
  }
  return {
    exports: [...values].sort(byCodeUnit),
    types: [...types].sort(byCodeUnit),
  };
}

export function extractStructure(opts: ExtractOptions): Structure {
  return new Extractor(opts).run();
}

/** Flatten a slot's classes over every condition. */
export function flatten(classes: Classes | undefined): Set<string> {
  const out = new Set<string>();
  if (!classes) return out;
  for (const set of classes.values()) for (const tok of set) out.add(tok);
  return out;
}
