import { describe, expect, it } from "vitest";
import {
  biomeFormat,
  biomeLintFix,
  biomeTailwindNames,
} from "../../scripts/base-diff/biome.js";
import {
  alignImportAliases,
  cvaObjectSyntax,
  dropDeclarationTypes,
  hoistExports,
  type NormaliseContext,
  naturalCompare,
  normaliseBase,
  oursShape,
  pruneUnusedImports,
  reactNamespaceImport,
  rewriteImports,
  setUseClient,
  sortJsxAttributes,
  stripComments,
} from "../../scripts/base-diff/normalise.js";
import { assertNoDuplicateAttributes } from "../../scripts/base-diff/pipeline.js";

const BADGE = "packages/ui-atoms/src/components/badge/index.tsx";
const CHAT = "packages/ui-atoms/src/components/chat/chat-bubble.tsx";
const HOOK = "packages/ui-atoms/src/hooks/use-composer-editor.ts";
const F = "base.tsx";
const RENDER_ATTR = /render=\{/g;
const DUPLICATED = /duplicated the attribute `render`/;

describe("rewriteImports", () => {
  it("maps registry paths to this package's relative ESM paths", () => {
    const out = rewriteImports(
      [
        'import { cn } from "@/registry/default/lib/utils";',
        'import { Button } from "@/registry/default/ui/button";',
        'import { useMediaQuery } from "@/registry/default/hooks/use-media-query";',
        'import { cva } from "class-variance-authority";',
        'import { Toggle } from "@base-ui/react/toggle";',
      ].join("\n"),
      F,
      { ours: BADGE },
    );
    expect(out).toContain('from "../../utils.js"');
    expect(out).toContain('from "../button/index.js"');
    expect(out).toContain('from "../../hooks/use-media-query.js"');
    expect(out).toContain('from "cva"');
    expect(out).toContain('from "@base-ui/react/toggle"');
  });

  it("resolves relative to where our file lives, and adds .js to kit siblings", () => {
    const code = [
      'import { cn } from "@/registry/default/lib/utils";',
      'import { X } from "./chat-message-layout";',
      'import { getComposerQuery } from "@/registry/default/lib/composer-query";',
    ].join("\n");
    const chat = rewriteImports(code, F, { ours: CHAT });
    expect(chat).toContain('from "../../utils.js"');
    expect(chat).toContain('from "./chat-message-layout.js"');
    const hook = rewriteImports(code, "base.ts", { ours: HOOK });
    expect(hook).toContain('from "../utils.js"');
    expect(hook).toContain('from "../lib/composer-query.js"');
  });

  it("maps shadcn's `cn` module", () => {
    expect(rewriteImports('import { cn } from "cn";', F, { ours: BADGE })).toBe(
      'import { cn } from "../../utils.js";',
    );
  });
});

describe("setUseClient", () => {
  it("adds the directive our file needs and removes one it must not carry", () => {
    expect(setUseClient("const a = 1;\n", F, true)).toBe(
      '"use client";\n\nconst a = 1;\n',
    );
    expect(setUseClient('"use client";\nconst a = 1;\n', F, false)).toBe(
      "\nconst a = 1;\n",
    );
    expect(setUseClient('"use client";\nconst a = 1;\n', F, true)).toBe(
      '"use client";\nconst a = 1;\n',
    );
  });
});

describe("cvaObjectSyntax", () => {
  it("turns positional cva(base, config) into cva({ base, ...config })", () => {
    expect(
      cvaObjectSyntax(
        'const v = cva("a b", { variants: { size: { sm: "c" } }, defaultVariants: { size: "sm" } });',
        F,
      ),
    ).toBe(
      'const v = cva({ base: "a b", variants: { size: { sm: "c" } }, defaultVariants: { size: "sm" } });',
    );
    expect(cvaObjectSyntax('const v = cva("a");', F)).toBe(
      'const v = cva({ base: "a" });',
    );
  });

  it("leaves the object form alone", () => {
    const code = 'const v = cva({ base: "a" });';
    expect(cvaObjectSyntax(code, F)).toBe(code);
  });
});

describe("reactNamespaceImport", () => {
  it("rewrites the default-type import to the namespace form", () => {
    expect(reactNamespaceImport('import type React from "react";', F)).toBe(
      'import type * as React from "react";',
    );
    expect(reactNamespaceImport('import * as React from "react";', F)).toBe(
      'import * as React from "react";',
    );
  });
});

describe("dropDeclarationTypes", () => {
  it("drops component return types and exported declaration annotations", () => {
    const out = dropDeclarationTypes(
      [
        "export function A(p: P): React.ReactElement { return x; }",
        "export function useA(): Ctx { return c; }",
        "function helper(): number { return 1; }",
        "const inner = (): ReactElement | null => null;",
        "export const D: typeof X.Root = X.Root;",
      ].join("\n"),
      F,
    );
    expect(out).toContain("export function A(p: P) {");
    expect(out).toContain("export function useA() {");
    expect(out).toContain("function helper(): number {");
    expect(out).toContain("const inner = () => null;");
    expect(out).toContain("export const D = X.Root;");
  });

  it("keeps the annotation on a const our file also exports inline", () => {
    const code = 'export const W: string = "14rem";';
    expect(dropDeclarationTypes(code, F, { inline: new Set(["W"]) })).toBe(
      code,
    );
  });
});

describe("hoistExports", () => {
  it("moves inline value exports into one trailing block, types stay inline", () => {
    const out = hoistExports(
      [
        'import { Prim } from "m";',
        "export interface P { a: string }",
        "export type Q = P;",
        "export function A() {}",
        "export const b = 1, c = 2;",
        "export { Prim };",
      ].join("\n"),
      F,
    );
    expect(out).toContain("export interface P");
    expect(out).toContain("export type Q = P;");
    expect(out).toContain("\nfunction A() {}");
    expect(out).toContain("\nconst b = 1, c = 2;");
    expect(out.trimEnd().endsWith("export { A, b, c, Prim };")).toBe(true);
  });

  it("leaves inline what our file keeps inline", () => {
    const out = hoistExports(
      "export const W = 1;\nexport function A() {}\n",
      F,
      { inline: new Set(["W"]) },
    );
    expect(out).toContain("export const W = 1;");
    expect(out.trimEnd().endsWith("export { A };")).toBe(true);
  });
});

describe("pruneUnusedImports", () => {
  it("removes bindings nothing references and imports left empty", () => {
    const out = pruneUnusedImports(
      [
        'import type * as React from "react";',
        'import { type ReactElement, useState } from "react";',
        'import { cn } from "../../utils.js";',
        "const [a] = useState(cn());",
      ].join("\n"),
      F,
    );
    expect(out).not.toContain("* as React");
    expect(out).toContain('import { useState } from "react";');
    expect(out).toContain('import { cn } from "../../utils.js";');
  });
});

describe("alignImportAliases", () => {
  it("renames an import binding, and every reference, to our local name", () => {
    const aliases = new Map([["@base-ui/react/toast\0Toast", "BaseUIToast"]]);
    const out = alignImportAliases(
      [
        'import { Toast as ToastPrimitive } from "@base-ui/react/toast";',
        "type P = ToastPrimitive.Root.Props & { ToastPrimitive: string };",
        "const o = { ToastPrimitive };",
        "const x = <ToastPrimitive.Root>{a.ToastPrimitive}</ToastPrimitive.Root>;",
        "export { ToastPrimitive };",
      ].join("\n"),
      F,
      { aliases },
    );
    expect(out).toContain(
      'import { Toast as BaseUIToast } from "@base-ui/react/toast";',
    );
    expect(out).toContain(
      "type P = BaseUIToast.Root.Props & { ToastPrimitive: string };",
    );
    expect(out).toContain("const o = { ToastPrimitive: BaseUIToast };");
    expect(out).toContain(
      "<BaseUIToast.Root>{a.ToastPrimitive}</BaseUIToast.Root>",
    );
    expect(out).toContain("export { BaseUIToast as ToastPrimitive };");
  });

  it("does not rename onto a name the base already binds", () => {
    const aliases = new Map([["m\0A", "B"]]);
    const code = 'import { A } from "m";\nconst B = A;';
    expect(alignImportAliases(code, F, { aliases })).toBe(code);
  });
});

describe("stripComments", () => {
  it("removes line, block and JSX comments", () => {
    const out = stripComments(
      [
        "// header",
        "/** doc */",
        "const a = 1; // trailing",
        "const b = <div>{/* note */}<span /></div>;",
      ].join("\n"),
      F,
    );
    expect(out).toBe("const a = 1;\nconst b = <div><span /></div>;");
  });
});

describe("oursShape", () => {
  it("reads the export convention and return annotations off our file", () => {
    expect(oursShape("function A() {}\nexport { A };", F)).toMatchObject({
      shape: "house",
      annotates: false,
    });
    expect(
      oursShape("export function A(): ReactElement { return x; }", F),
    ).toMatchObject({ shape: "wholesale", annotates: true });
    const mixed = oursShape(
      "export const W = 1;\nfunction A() {}\nexport { A };",
      F,
    );
    expect(mixed.shape).toBe("house");
    expect([...mixed.inline]).toEqual(["W"]);
  });
});

describe("normaliseBase + Biome", () => {
  it("brings an upstream file to the exact house form", async () => {
    const base = [
      '"use client";',
      "",
      'import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";',
      'import type React from "react";',
      'import { cn } from "@/registry/default/lib/utils";',
      "",
      "export function Toolbar({",
      "  className,",
      "  ...props",
      "}: ToolbarPrimitive.Root.Props): React.ReactElement {",
      "  return (",
      '    <ToolbarPrimitive.Root className={cn("flex", className)} data-slot="toolbar" {...props} />',
      "  );",
      "}",
      "",
      "export { ToolbarPrimitive };",
      "",
    ].join("\n");
    const ctx: NormaliseContext = {
      ours: "packages/ui-atoms/src/components/toolbar/index.tsx",
      client: false,
      shape: "house",
      inline: new Set(),
      annotates: false,
      aliases: new Map(),
    };
    const out = await biomeFormat(normaliseBase(base, F, ctx), ctx.ours);
    expect(out).toBe(
      [
        'import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";',
        'import { cn } from "../../utils.js";',
        "",
        "function Toolbar({ className, ...props }: ToolbarPrimitive.Root.Props) {",
        "  return (",
        "    <ToolbarPrimitive.Root",
        '      className={cn("flex", className)}',
        '      data-slot="toolbar"',
        "      {...props}",
        "    />",
        "  );",
        "}",
        "",
        "export { Toolbar, ToolbarPrimitive };",
        "",
      ].join("\n"),
    );
  });
});

describe("sortJsxAttributes", () => {
  it("uses Biome's natural order: case-insensitive, numeric runs, uppercase first", () => {
    const names = [
      "b",
      "B",
      "a10",
      "a2",
      "data-x",
      "dataX",
      "onblur",
      "onBlur",
    ];
    expect([...names].sort(naturalCompare)).toEqual([
      "a2",
      "a10",
      "B",
      "b",
      "data-x",
      "dataX",
      "onBlur",
      "onblur",
    ]);
  });

  it("sorts within the runs between spreads, nested elements first", () => {
    expect(
      sortJsxAttributes(
        "const x = <A z={1} {...p} v={2} render={<B y={1} a={2} />} c />;",
        F,
      ),
    ).toBe("const x = <A z={1} {...p} c render={<B a={2} y={1} />} v={2} />;");
  });

  it("brings the base Biome corrupts into a form it leaves whole", async () => {
    const ours =
      "packages/ui-atoms/src/components/chat/chat-message-bubble.tsx";
    const base = [
      "const x = (",
      "  <ChatBubble",
      "    {...props}",
      '    align="end"',
      '    variant="muted"',
      "    grouped",
      '    data-slot="b"',
      "    className={c}",
      "    render={",
      "      <motion.div",
      "        initial={i}",
      "        variants={v}",
      "        onAnimationComplete={o}",
      "      />",
      "    }",
      "  />",
      ");",
      "",
    ].join("\n");
    const out = await biomeFormat(sortJsxAttributes(base, F), ours);
    expect(() => assertNoDuplicateAttributes(out, F)).not.toThrow();
    expect(out).toContain('variant="muted"');
    expect(out.match(RENDER_ATTR)).toHaveLength(1);
  });

  it("is guarded: a duplicated attribute fails the run", () => {
    expect(() =>
      assertNoDuplicateAttributes("const x = <A render={1} render={2} />;", F),
    ).toThrow(DUPLICATED);
  });
});

describe("Tailwind class rules on the base", () => {
  const base =
    'export function X() {\n  return <p className="break-words text-sm flex-shrink-0">x</p>;\n}\n';

  it("spells legacy utilities the Tailwind 4 way and changes nothing else", async () => {
    const out = await biomeTailwindNames(base, BADGE);
    expect(out).toContain("wrap-break-word");
    expect(out).toContain("shrink-0");
    expect(out).not.toContain("break-words");
    expect(out).not.toContain("flex-shrink-0");
    expect(out.split("\n")).toHaveLength(base.split("\n").length);
  });

  it("puts the base's classes in the order the linter keeps ours in", async () => {
    const ours =
      'export function X() {\n  return <p className="shrink-0 text-sm wrap-break-word">x</p>;\n}\n';
    const [fixedBase, fixedOurs] = await Promise.all([
      biomeLintFix(base, BADGE),
      biomeLintFix(ours, BADGE),
    ]);
    expect(fixedBase).toBe(fixedOurs);
  });
});
