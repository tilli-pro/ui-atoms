/**
 * Reads the Storybook story files: which component each belongs to, its stories in order,
 * each story's source (its `render` function or its `args` as JSX), the docs descriptions,
 * and the comments the authors left for readers of the file.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "@babel/parser";
import { STORIES } from "./paths.js";

export interface StoryInfo {
  /** export name */
  name: string;
  description?: string;
  /** JSX a reader can copy: the render body, or the args written as an element */
  snippet: string;
  hasPlay: boolean;
  /** the story is driven only by args (no render of its own) */
  argsOnly: boolean;
}

export interface StoryFile {
  /** file name without `.stories.tsx` */
  id: string;
  path: string;
  title?: string;
  /** the component the meta names, by identifier */
  component?: string;
  description?: string;
  /** comments above the meta and on the meta's decorators/args */
  notes: string[];
  stories: StoryInfo[];
  /** top-level helpers (functions, constants) that the stories use */
  helpers: string;
  /** the import lines, for a reader reproducing a story */
  imports: string;
}

const STORY_SUFFIX = ".stories.tsx";

/** Story files grouped by the component directory they document. */
export function listStoryFiles(components: string[]): {
  byComponent: Map<string, string[]>;
  other: string[];
} {
  const byComponent = new Map<string, string[]>();
  const other: string[] = [];
  const files = readdirSync(STORIES)
    .filter((f) => f.endsWith(STORY_SUFFIX))
    .sort();
  for (const file of files) {
    const id = file.slice(0, -STORY_SUFFIX.length);
    const owner = components.includes(id)
      ? id
      : components.find((c) => id.startsWith(`${c}-`));
    if (!owner) {
      other.push(id);
      continue;
    }
    const list = byComponent.get(owner) ?? [];
    // The component's own file first, then its companions (e.g. `accordion-framing`).
    if (id === owner) list.unshift(id);
    else list.push(id);
    byComponent.set(owner, list);
  }
  return { byComponent, other };
}

const unwrap = (node: any): any =>
  node &&
  (node.type === "TSSatisfiesExpression" || node.type === "TSAsExpression")
    ? unwrap(node.expression)
    : node;

const prop = (obj: any, key: string): any =>
  obj?.properties?.find(
    (p: any) =>
      (p.type === "ObjectProperty" || p.type === "ObjectMethod") &&
      ((p.key.type === "Identifier" && p.key.name === key) ||
        (p.key.type === "StringLiteral" && p.key.value === key)),
  );

function stringValue(node: any): string | undefined {
  if (!node) return;
  if (node.type === "StringLiteral") return node.value;
  if (node.type === "TemplateLiteral" && node.expressions.length === 0)
    return node.quasis.map((q: any) => q.value.cooked).join("");
  if (node.type === "BinaryExpression" && node.operator === "+") {
    const a = stringValue(node.left);
    const b = stringValue(node.right);
    return a !== undefined && b !== undefined ? a + b : undefined;
  }
}

function docsDescription(
  obj: any,
  key: "story" | "component",
): string | undefined {
  const parameters = unwrap(prop(obj, "parameters")?.value);
  const docs = unwrap(prop(parameters, "docs")?.value);
  const description = unwrap(prop(docs, "description")?.value);
  return stringValue(prop(description, key)?.value);
}

function commentText(comments: any[] | undefined): string[] {
  return (comments ?? [])
    .map((c) =>
      c.type === "CommentLine"
        ? c.value.trim()
        : c.value
            .split("\n")
            .map((l: string) => l.replace(/^\s*\*\s?/, ""))
            .join("\n")
            .trim(),
    )
    .filter((t: string) => t && !t.startsWith("biome-ignore"));
}

/** Joins consecutive line comments into paragraphs. */
function paragraphs(lines: string[]): string[] {
  return lines.length ? [lines.join(" ").replace(/\s+/g, " ").trim()] : [];
}

function jsxAttr(
  name: string,
  node: any,
  src: (n: any) => string,
): string | undefined {
  const v = unwrap(node);
  if (v.type === "StringLiteral") return `${name}=${JSON.stringify(v.value)}`;
  if (v.type === "BooleanLiteral") return v.value ? name : `${name}={false}`;
  if (v.type === "NumericLiteral") return `${name}={${v.value}}`;
  if (
    v.type === "CallExpression" &&
    v.callee.type === "Identifier" &&
    v.callee.name === "fn"
  )
    return;
  return `${name}={${src(v)}}`;
}

export function readStoryFile(id: string): StoryFile {
  const path = join(STORIES, `${id}${STORY_SUFFIX}`);
  const text = readFileSync(path, "utf8");
  const ast = parse(text, {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
    attachComment: true,
  });
  const src = (node: any) => text.slice(node.start, node.end);
  const file: StoryFile = {
    id,
    path,
    notes: [],
    stories: [],
    helpers: "",
    imports: "",
  };
  let metaObj: any;
  const helpers: string[] = [];
  const imports: string[] = [];
  for (const stmt of ast.program.body as any[]) {
    if (stmt.type === "ImportDeclaration") {
      if (stmt.importKind !== "type" && stmt.source.value !== "storybook/test")
        imports.push(src(stmt));
      continue;
    }
    const isMeta =
      stmt.type === "VariableDeclaration" &&
      stmt.declarations[0]?.id?.name === "meta";
    if (isMeta) {
      metaObj = unwrap(stmt.declarations[0].init);
      file.notes.push(...paragraphs(commentText(stmt.leadingComments)));
      for (const p of metaObj.properties ?? [])
        file.notes.push(...paragraphs(commentText(p.leadingComments)));
      continue;
    }
    if (
      stmt.type === "ExportNamedDeclaration" &&
      stmt.declaration?.type === "VariableDeclaration"
    ) {
      const decl = stmt.declaration.declarations[0];
      const name = decl.id.name;
      const obj = unwrap(decl.init);
      if (obj?.type !== "ObjectExpression") continue;
      const render = prop(obj, "render");
      const args = unwrap(prop(obj, "args")?.value);
      const metaArgs = unwrap(prop(metaObj, "args")?.value);
      let snippet: string;
      if (render) {
        const fnNode =
          render.type === "ObjectMethod" ? render : unwrap(render.value);
        const body = fnNode.body;
        snippet =
          body.type === "BlockStatement"
            ? src(fnNode)
            : src(
                body.type === "JSXElement" || body.type === "JSXFragment"
                  ? body
                  : fnNode,
              );
        if (body.type !== "BlockStatement" && body.extra?.parenthesized)
          snippet = src(body);
        // A render that reads its `args` is only copyable with their values: bind them first.
        const param = fnNode.params?.[0];
        if (
          param?.type === "Identifier" &&
          new RegExp(`\\b${param.name}\\b`).test(src(body))
        ) {
          const merged = new Map<string, string>();
          for (const source of [metaArgs, args])
            for (const p of source?.properties ?? []) {
              if (p.type !== "ObjectProperty" || p.key.type !== "Identifier")
                continue;
              const value = src(p.value);
              // `fn()` is Storybook's spy; outside Storybook it is any handler.
              merged.set(p.key.name, /^fn\(/.test(value) ? "() => {}" : value);
            }
          const binding = `const ${param.name} = { ${[...merged]
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ")} };`;
          snippet =
            body.type === "BlockStatement"
              ? `${binding}\n\n${dedent(snippet)}`
              : `${binding}\n\n${dedent(src(body))}`;
        }
      } else {
        const component = file.component ?? "Component";
        const attrs: string[] = [];
        let children: string | undefined;
        for (const source of [metaArgs, args]) {
          for (const p of source?.properties ?? []) {
            if (p.type !== "ObjectProperty" || p.key.type !== "Identifier")
              continue;
            if (p.key.name === "children") {
              const v = unwrap(p.value);
              children = v.type === "StringLiteral" ? v.value : `{${src(v)}}`;
              continue;
            }
            const a = jsxAttr(p.key.name, p.value, src);
            const i = attrs.findIndex((x) => x.split("=")[0] === p.key.name);
            if (i !== -1) attrs.splice(i, 1);
            if (a) attrs.push(a);
          }
        }
        const open = [component, ...attrs].join(" ");
        snippet =
          children === undefined
            ? `<${open} />`
            : `<${open}>${children}</${component}>`;
      }
      const info: StoryInfo = {
        name,
        snippet: dedent(snippet),
        hasPlay: Boolean(prop(obj, "play")),
        argsOnly: !render,
      };
      const description = docsDescription(obj, "story");
      if (description) info.description = description;
      file.stories.push(info);
      continue;
    }
    if (stmt.type === "ExportDefaultDeclaration") continue;
    if (stmt.type === "TSTypeAliasDeclaration" && stmt.id.name === "Story")
      continue;
    helpers.push(src(stmt));
  }
  if (metaObj) {
    const title = stringValue(prop(metaObj, "title")?.value);
    if (title) file.title = title;
    const component = unwrap(prop(metaObj, "component")?.value);
    if (component?.type === "Identifier") {
      file.component = component.name;
      // Args-only stories were written before the component was known.
      for (const s of file.stories)
        if (s.argsOnly)
          s.snippet = s.snippet
            .replace(/^<Component\b/, `<${component.name}`)
            .replace(/<\/Component>$/, `</${component.name}>`);
    }
    const description = docsDescription(metaObj, "component");
    if (description) file.description = description;
  }
  file.helpers = helpers.join("\n\n");
  file.imports = imports.join("\n");
  return file;
}

/** Removes the common indentation of every line after the first. */
export function dedent(code: string): string {
  const lines = code.split("\n");
  if (lines.length < 2) return code;
  const rest = lines.slice(1).filter((l) => l.trim());
  const indent = Math.min(...rest.map((l) => /^ */.exec(l)?.[0].length ?? 0));
  return [
    lines[0],
    ...lines
      .slice(1)
      .map((l) => l.slice(Math.min(indent, /^ */.exec(l)?.[0].length ?? 0))),
  ].join("\n");
}
