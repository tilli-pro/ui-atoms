/**
 * Reads a component's emitted declarations (`packages/ui-atoms/dist/components/<x>/index.d.ts`,
 * written by `tsc -p tsconfig.build.json`) for each export's props type, and the props the
 * package adds on top of the type it extends (Base UI's, `useRender`'s or a DOM element's).
 */
import { parse } from "@babel/parser";

export interface PropMember {
  name: string;
  type: string;
  optional: boolean;
  doc?: string;
}

export interface PropsInfo {
  /** the props type the export takes, as written (`ButtonProps`, `BaseUIDialog.Trigger.Props`) */
  type: string;
  /** the chain of local declarations followed, outermost first */
  chain: string[];
  /** the non-local type(s) at the bottom of the chain: what the props extend */
  base: string[];
  /** members the package declares itself, outermost declaration first */
  own: PropMember[];
}

export interface DeclInfo {
  name: string;
  /** "function" | "const" */
  form: "function" | "const";
  doc?: string;
  props?: PropsInfo;
  /** the declared type for consts that are not components (contexts, handles, constants) */
  signature?: string;
}

interface LocalType {
  kind: "interface" | "alias";
  extends: string[];
  members: PropMember[];
  /** alias right-hand side */
  target?: string;
  doc?: string;
}

const collapse = (s: string) => s.replace(/\s+/g, " ").trim();

function docOf(node: any, text: string): string | undefined {
  const comments: any[] = node.leadingComments ?? [];
  const block = [...comments]
    .reverse()
    .find((c) => c.type === "CommentBlock" && c.value.startsWith("*"));
  if (!block) return;
  void text;
  return block.value
    .replace(/^\*/, "")
    .split("\n")
    .map((line: string) => line.replace(/^\s*\*\s?/, ""))
    .join("\n")
    .trim()
    .replace(/\n{3,}/g, "\n\n");
}

export function readDeclarations(text: string): {
  decls: Map<string, DeclInfo>;
  exported: string[];
  aliases: Map<string, string>;
} {
  const ast = parse(text, {
    sourceType: "module",
    plugins: [["typescript", { dts: true }]],
    attachComment: true,
  });
  const src = (node: any) => text.slice(node.start, node.end);
  const types = new Map<string, LocalType>();
  const decls = new Map<string, DeclInfo>();
  const exported: string[] = [];
  const aliases = new Map<string, string>();

  const visit = (node: any, outer: any) => {
    const doc = docOf(outer, text) ?? docOf(node, text);
    switch (node.type) {
      case "TSInterfaceDeclaration": {
        const members: PropMember[] = [];
        for (const m of node.body.body) {
          if (m.type !== "TSPropertySignature" || m.key.type !== "Identifier")
            continue;
          const member: PropMember = {
            name: m.key.name,
            type: m.typeAnnotation
              ? collapse(src(m.typeAnnotation.typeAnnotation))
              : "unknown",
            optional: Boolean(m.optional),
          };
          const memberDoc = docOf(m, text);
          if (memberDoc) member.doc = memberDoc;
          members.push(member);
        }
        const local: LocalType = {
          kind: "interface",
          extends: (node.extends ?? []).map((e: any) => collapse(src(e))),
          members,
        };
        if (doc) local.doc = doc;
        types.set(node.id.name, local);
        break;
      }
      case "TSTypeAliasDeclaration": {
        const local: LocalType = {
          kind: "alias",
          extends: [],
          members: [],
          target: collapse(src(node.typeAnnotation)),
        };
        if (node.typeAnnotation.type === "TSTypeLiteral") {
          for (const m of node.typeAnnotation.members) {
            if (m.type !== "TSPropertySignature" || m.key.type !== "Identifier")
              continue;
            local.members.push({
              name: m.key.name,
              type: m.typeAnnotation
                ? collapse(src(m.typeAnnotation.typeAnnotation))
                : "unknown",
              optional: Boolean(m.optional),
              ...(docOf(m, text) ? { doc: docOf(m, text) as string } : {}),
            });
          }
        }
        if (doc) local.doc = doc;
        types.set(node.id.name, local);
        break;
      }
      case "TSDeclareFunction": {
        const first = node.params?.[0];
        const ann = first?.typeAnnotation?.typeAnnotation;
        const info: DeclInfo = { name: node.id.name, form: "function" };
        if (doc) info.doc = doc;
        if (ann)
          info.props = {
            type: collapse(src(ann)),
            chain: [],
            base: [],
            own: [],
          };
        decls.set(node.id.name, info);
        break;
      }
      case "VariableDeclaration": {
        for (const d of node.declarations) {
          if (d.id.type !== "Identifier") continue;
          const ann = d.id.typeAnnotation?.typeAnnotation;
          const info: DeclInfo = { name: d.id.name, form: "const" };
          if (doc) info.doc = doc;
          if (
            ann?.type === "TSFunctionType" &&
            ann.parameters?.[0]?.typeAnnotation
          ) {
            const p = ann.parameters[0].typeAnnotation.typeAnnotation;
            info.props = {
              type: collapse(src(p)),
              chain: [],
              base: [],
              own: [],
            };
          } else if (ann) {
            info.signature = collapse(src(ann));
          }
          decls.set(d.id.name, info);
        }
        break;
      }
      default:
    }
  };

  for (const stmt of ast.program.body as any[]) {
    if (stmt.type === "ExportNamedDeclaration") {
      if (stmt.declaration) {
        visit(stmt.declaration, stmt);
        const d = stmt.declaration;
        if (d.id?.name) exported.push(d.id.name);
        if (d.declarations)
          for (const v of d.declarations) exported.push(v.id.name);
      }
      for (const spec of stmt.specifiers ?? []) {
        const local = spec.local?.name;
        const name = spec.exported?.name ?? local;
        if (!name) continue;
        exported.push(name);
        if (local && local !== name) aliases.set(name, local);
      }
    } else {
      visit(stmt, stmt);
    }
  }

  // Resolve each props type through the local declarations.
  for (const info of decls.values()) {
    if (!info.props) continue;
    const seen = new Set<string>();
    const queue = [info.props.type];
    while (queue.length) {
      const name = queue.shift() as string;
      const local = types.get(name);
      if (!local || seen.has(name)) {
        if (!(local || info.props.base.includes(name)))
          info.props.base.push(name);
        continue;
      }
      seen.add(name);
      info.props.chain.push(name);
      info.props.own.push(
        ...local.members.filter(
          (m) => !info.props?.own.some((o) => o.name === m.name),
        ),
      );
      if (local.kind === "interface") queue.push(...local.extends);
      else if (local.target && local.members.length === 0) {
        // `A = B & { … }` and `A = Omit<B, …>` stay as written; a bare name is followed.
        if (/^[\w.]+$/.test(local.target)) queue.push(local.target);
        else info.props.base.push(local.target);
      }
    }
  }
  return { decls, exported: [...new Set(exported)], aliases };
}
