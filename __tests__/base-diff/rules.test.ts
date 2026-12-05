import { describe, expect, it } from "vitest";
import { compareStructure } from "../../scripts/base-diff/compare.js";
import { extractStructure } from "../../scripts/base-diff/extract.js";
import {
  collapseSizeRamp,
  loadSizeRampRule,
  parseSizeRampRule,
  SIZE_RAMP,
  utilityRoot,
} from "../../scripts/base-diff/rules.js";

const NO_LIST = /HOLD_BACK/;

describe("size-ramp hold-back", () => {
  it("collapses each responsive pair to its sm: member", () => {
    expect(
      collapseSizeRamp(
        "h-8.5 px-2 text-base sm:h-7.5 sm:text-sm [&_svg]:size-4.5 sm:[&_svg]:size-4".split(
          " ",
        ),
      ),
    ).toEqual(["px-2", "h-7.5", "text-sm", "[&_svg]:size-4"]);
  });

  it("leaves an unpaired sm: class and a listed layout exception alone", () => {
    expect(collapseSizeRamp(["block", "sm:hidden"])).toEqual([
      "block",
      "sm:hidden",
    ]);
    expect(
      collapseSizeRamp(["flex-col", "sm:flex-row"], ["sm:flex-row"]),
    ).toEqual(["flex-col", "sm:flex-row"]);
    // a colour and a size are not one utility
    expect(collapseSizeRamp(["text-foreground", "sm:text-sm"])).toEqual([
      "text-foreground",
      "sm:text-sm",
    ]);
  });

  it("identifies the utility a class sets", () => {
    expect(utilityRoot("h-8.5")).toBe("h");
    expect(utilityRoot("min-w-5.5")).toBe("min-w");
    expect(utilityRoot("text-base/4.5")).toBe("text");
    expect(utilityRoot("px-[calc(--spacing(3)-1px)]")).toBe("px");
    expect(utilityRoot("[--thumb-size:--spacing(5)]")).toBe("[--thumb-size");
    expect(utilityRoot("flex-row")).toBe("flex-row");
  });

  it("reads its file list and exceptions from the hold-back test itself", () => {
    const rule = loadSizeRampRule();
    expect(
      rule.files.has("packages/ui-atoms/src/components/tabs/index.tsx"),
    ).toBe(true);
    expect(
      rule.files.has("packages/ui-atoms/src/components/drawer/index.tsx"),
    ).toBe(false);
    expect(
      rule.exceptions["packages/ui-atoms/src/components/calendar/index.tsx"],
    ).toEqual(["sm:flex-row"]);
    expect(() => parseSizeRampRule("const OTHER = [];")).toThrow(NO_LIST);
  });

  it("reports what the rule explains apart from what it does not", () => {
    const code = (cls: string) =>
      `function B() { return <b className="${cls}" data-slot="b" />; }`;
    const baseCode = code("rounded h-9 sm:h-8 opacity-80");
    const base = extractStructure({ path: "b.tsx", code: baseCode });
    const ruled = extractStructure({
      path: "b.tsx",
      code: baseCode,
      transform: (t) => collapseSizeRamp(t),
    });
    const ours = extractStructure({
      path: "o.tsx",
      code: code("rounded h-8 opacity-72"),
    });
    const diff = compareStructure(base, ours, { rule: SIZE_RAMP, base: ruled });
    expect(diff.slots.b).toEqual({
      added: ["opacity-72"],
      removed: ["opacity-80"],
      explained: {
        rule: SIZE_RAMP,
        added: ["h-8"],
        removed: ["h-9", "sm:h-8"],
      },
    });
  });
});

describe("compareStructure", () => {
  it("reports a class set that moved to another key once, not as two changes", () => {
    const base = extractStructure({
      path: "b.tsx",
      code: `function T() { return <div data-slot="toast"><div className="flex gap-2" /></div>; }`,
    });
    const ours = extractStructure({
      path: "o.tsx",
      code: `function Body() { return <div className="flex gap-2" />; }`,
    });
    const diff = compareStructure(base, ours);
    expect(diff.moved).toEqual({ "toast > div": "@Body > div" });
    expect(diff.slots).toEqual({});
  });

  it("compares per variant where both sides derive the same condition", () => {
    const base = extractStructure({
      path: "b.tsx",
      code: `const v = cva("a", { variants: { size: { sm: "h-6" } } });
        function P() { return <i className={v()} data-slot="p" />; }`,
    });
    const ours = extractStructure({
      path: "o.tsx",
      code: `const v = cva({ base: "a h-6", variants: { size: { sm: "h-5" } } });
        function P() { return <i className={v()} data-slot="p" />; }`,
    });
    expect(compareStructure(base, ours).slots.p).toEqual({
      added: ["h-5"],
      removed: [],
      variants: { "size=sm": { added: ["h-5"], removed: ["h-6"] } },
    });
  });
});
