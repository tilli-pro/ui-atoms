import { describe, expect, it } from "vitest";
import { compareStructure } from "../../scripts/base-diff/compare.js";
import {
  type Classes,
  extractStructure,
  flatten,
  type Structure,
} from "../../scripts/base-diff/extract.js";
import { moduleId } from "../../scripts/base-diff/pipeline.js";

function extract(code: string, path = "x.tsx"): Structure {
  return extractStructure({ path, code });
}

const tokens = (c: Classes | undefined) => [...flatten(c)].sort();
const byCond = (c: Classes | undefined) =>
  Object.fromEntries([...(c ?? new Map())].map(([k, v]) => [k, [...v].sort()]));

describe("class extraction", () => {
  it("reads cn(...) on a slotted element, with conditions", () => {
    const s = extract(`
      function Tabs({ className, variant }) {
        return (
          <Root
            className={cn(
              "flex gap-2",
              variant === "underline" ? "border-b" : "rounded-lg bg-muted",
              inset && "ps-8",
              className,
            )}
            data-slot="tabs"
          />
        );
      }
    `);
    expect(byCond(s.slots.get("tabs"))).toEqual({
      "": ["flex", "gap-2"],
      "variant=underline": ["border-b"],
      "variant!=underline": ["bg-muted", "rounded-lg"],
      inset: ["ps-8"],
    });
  });

  it("reads a positional cva with variants and compound variants", () => {
    const s = extract(`
      const v = cva("base-a", {
        variants: { size: { sm: "h-6", lg: "h-9" }, tone: { muted: "opacity-80" } },
        compoundVariants: [{ size: "lg", tone: "muted", className: "px-4" }],
      });
      function Part({ className, size }) {
        return <span className={cn(v({ size }), className)} data-slot="part" />;
      }
    `);
    expect(byCond(s.slots.get("part"))).toEqual({
      "": ["base-a"],
      "size=sm": ["h-6"],
      "size=lg": ["h-9"],
      "tone=muted": ["opacity-80"],
      "size=lg,tone=muted": ["px-4"],
    });
  });

  it("applies only the option, and the compounds, a call pins to a literal", () => {
    const s = extract(`
      const v = cva({
        base: "a",
        variants: { dir: { up: "top-0", down: "bottom-0" }, size: { sm: "h-6" } },
        compoundVariants: [{ dir: "down", size: "sm", className: "pb-1" }],
      });
      function Up({ size }) { return <i className={v({ dir: "up", size })} data-slot="up" />; }
    `);
    expect(byCond(s.slots.get("up"))).toEqual({
      "": ["a"],
      "dir=up": ["top-0"],
      "size=sm": ["h-6"],
    });
  });

  it("pairs parts the base repeats with the one shared part of ours", () => {
    const base = extract(`
      function A() { return <p data-slot="a"><b className="x y" /></p>; }
      function B() { return <p data-slot="b"><b className="x y" /></p>; }
    `);
    const ours = extract(`
      function Body() { return <b className="x y" />; }
      function A() { return <p data-slot="a"><Body /></p>; }
      function B() { return <p data-slot="b"><Body /></p>; }
    `);
    const diff = compareStructure(base, ours);
    expect(diff.moved).toEqual({ "a > b": "@Body > b", "b > b": "@Body > b" });
    expect(diff.slots).toEqual({});
  });

  it("reads the object-form cva the same way", () => {
    const positional = extract(`
      const v = cva("a", { variants: { size: { sm: "b" } } });
      function P() { return <i className={v()} data-slot="p" />; }
    `);
    const object = extract(`
      const v = cva({ base: "a", variants: { size: { sm: "b" } } });
      function P() { return <i className={v()} data-slot="p" />; }
    `);
    expect(byCond(object.slots.get("p"))).toEqual(
      byCond(positional.slots.get("p")),
    );
  });

  it("resolves interpolated constants and record lookups", () => {
    const s = extract(`
      const layout = "inline-flex items-center";
      const sizes = { default: "h-7", sm: "h-6" };
      function Item({ size }) {
        return <b className={\`\${layout} gap-1 \${sizes[size]}\`} data-slot="item" />;
      }
    `);
    expect(byCond(s.slots.get("item"))).toEqual({
      "": ["gap-1", "inline-flex", "items-center"],
      "size=default": ["h-7"],
      "size=sm": ["h-6"],
    });
  });

  it("files a house triple's styled classes under the primitive's slot", () => {
    const base = extract(`
      export function Badge({ className, ...props }) {
        const defaultProps = { className: cn("rounded", className), "data-slot": "badge" };
        return useRender({ props: mergeProps(defaultProps, props) });
      }
    `);
    const ours = extract(`
      const badgeVariants = cva({ base: "rounded" });
      function BadgePrimitive({ render, ...props }) {
        const defaultProps = { "data-slot": "badge" };
        return useRender({ props: mergeProps(defaultProps, props), render });
      }
      function Badge({ className, ...props }) {
        return <BadgePrimitive className={cn(badgeVariants(), className)} {...props} />;
      }
      export { Badge, BadgePrimitive, badgeVariants };
    `);
    expect(tokens(base.slots.get("badge"))).toEqual(["rounded"]);
    expect(tokens(ours.slots.get("badge"))).toEqual(["rounded"]);
    const diff = compareStructure(base, ours);
    expect(diff.slots).toEqual({});
    expect(diff.exports.added).toEqual(["BadgePrimitive", "badgeVariants"]);
  });

  it("follows a named class prop into the slot the primitive applies it to", () => {
    const s = extract(`
      function InputPrimitive({ className, inputClassName, ...props }) {
        const inner = { className: inputClassName, "data-slot": "input", ...props };
        return <span className={className} data-slot="input-control"><input {...inner} /></span>;
      }
      function Input({ className, ...props }) {
        return <InputPrimitive className={cn("border", className)} inputClassName="px-2" {...props} />;
      }
    `);
    expect(tokens(s.slots.get("input-control"))).toEqual(["border"]);
    expect(tokens(s.slots.get("input"))).toEqual(["px-2"]);
  });

  it("files unslotted elements under the enclosing slot, by imported name", () => {
    const s = extract(`
      import { Toast as BaseUIToast } from "@base-ui/react/toast";
      function T() {
        return <div data-slot="toast"><BaseUIToast.Content className="p-2" /></div>;
      }
    `);
    expect(tokens(s.slots.get("toast > Toast.Content"))).toEqual(["p-2"]);
  });

  it("keeps an imported class value as one reference token", () => {
    const s = extractStructure({
      path: ".coss-base/pagination.tsx",
      code: `
        import { buttonVariants } from "@/registry/default/ui/button";
        function Link({ className }) {
          return <a className={cn(buttonVariants({ variant: "ghost" }), className)} data-slot="pagination-link" />;
        }
      `,
      moduleId: (spec) => moduleId(".coss-base/pagination.tsx", spec),
    });
    expect(tokens(s.slots.get("pagination-link"))).toEqual([
      "{components/button#buttonVariants()}",
    ]);
  });

  it("separates value and type exports", () => {
    const s = extract(`
      export interface P {}
      export type Q = P;
      export function A() {}
      export const b = 1;
      function C() {}
      export { C, type P as R };
    `);
    expect(s.exports).toEqual(["A", "C", "b"]);
    expect(s.types).toEqual(["P", "Q", "R"]);
  });
});

describe("moduleId", () => {
  it("names an import the same way from either tree", () => {
    expect(
      moduleId(
        ".coss-base/tabs.tsx",
        "@/registry/default/ui/segmented-control",
      ),
    ).toBe("components/segmented-control");
    expect(
      moduleId(
        "packages/ui-atoms/src/components/tabs/index.tsx",
        "../segmented-control/index.js",
      ),
    ).toBe("components/segmented-control");
    expect(
      moduleId(".coss-base/chat/chat-message.tsx", "./chat-message-layout"),
    ).toBe("components/chat/chat-message-layout");
    expect(
      moduleId(
        "packages/ui-atoms/src/components/chat/chat-message.tsx",
        "./chat-message-layout.js",
      ),
    ).toBe("components/chat/chat-message-layout");
    expect(moduleId("x.tsx", "@base-ui/react/tabs")).toBe(
      "@base-ui/react/tabs",
    );
  });
});
