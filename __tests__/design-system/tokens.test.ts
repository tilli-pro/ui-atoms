import { describe, expect, it } from "vitest";
import { colorValueProblem } from "../../scripts/design-system/color.js";
import {
  MODES,
  parseUtilities,
  partitionColorValues,
  readThemeTables,
  resolveRadius,
  THEMES,
} from "../../scripts/design-system/tokens.js";

describe("design-system token extraction", () => {
  it("reads the custom properties of each @utility block, in order", () => {
    const css = `
      @utility theme-x-light {
        /* a comment */
        --background: oklch(1 0 0);
        --foreground: oklch(0.145 0 0);
        color: red;
      }
      @utility theme-x-dark { --background: oklch(0.145 0 0); }`;
    const utilities = parseUtilities(css);
    expect([...utilities.keys()]).toEqual(["theme-x-light", "theme-x-dark"]);
    expect(utilities.get("theme-x-light")).toEqual([
      ["background", "oklch(1 0 0)"],
      ["foreground", "oklch(0.145 0 0)"],
    ]);
  });

  it("accepts colour literals and aliases, and rejects var(), color-mix() and named colours", () => {
    for (const ok of [
      "#fff",
      "#0077CC",
      "oklch(0.56 0.16 249.8)",
      "rgb(0 0 0 / 50%)",
      "{brand}",
    ])
      expect(colorValueProblem(ok), ok).toBeUndefined();
    expect(colorValueProblem("var(--brand)")).toMatch(/var\(\)/);
    expect(
      colorValueProblem("color-mix(in oklch, var(--a) 20%, white)"),
    ).toMatch(/var\(\)|color-mix/);
    expect(colorValueProblem("color-mix(in oklch, red 20%, white)")).toMatch(
      /color-mix/,
    );
    expect(colorValueProblem("transparent")).toMatch(/named/);
  });

  it("partitions values into the list shape, keeping the reason for each rejection", () => {
    const { accepted, rejected } = partitionColorValues(
      [
        ["brand", "oklch(0.56 0.16 249.8)"],
        ["ring", "var(--brand)"],
        ["muted", "color-mix(in oklch, var(--seed-neutral) 8%, white)"],
      ],
      "test",
    );
    expect(accepted).toEqual([["brand", "oklch(0.56 0.16 249.8)"]]);
    expect(rejected.map((r) => r.name)).toEqual(["ring", "muted"]);
    expect(rejected.every((r) => r.where === "test" && r.reason)).toBe(true);
  });

  it("finds every theme in light and dark, with literal colour values only", () => {
    const tables = readThemeTables();
    for (const theme of THEMES)
      for (const mode of MODES) {
        const values = tables.base[theme][mode];
        expect(Object.keys(values).length, `${theme} ${mode}`).toBeGreaterThan(
          40,
        );
        for (const [name, value] of Object.entries(values))
          expect(
            colorValueProblem(value),
            `${theme} ${mode} --${name}`,
          ).toBeUndefined();
      }
    // the seeded theme is the one place the source computes colours
    expect(
      partitionColorValues(tables.seeded, "seeded").rejected.length,
    ).toBeGreaterThan(0);
  });

  it("resolves the radius steps to pixels at a 16px root", () => {
    expect(resolveRadius("calc(var(--radius) - 4px)", "0.625rem")).toBe("6px");
    expect(resolveRadius("var(--radius)", "0.625rem")).toBe("10px");
    expect(resolveRadius("calc(var(--radius) + 4px)", "0.625rem")).toBe("14px");
  });
});
