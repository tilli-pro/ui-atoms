/**
 * The generated `design-system/`: complete, deterministic, inside the artifact format's
 * limits, and `--check` notices a stale copy. Needs `pnpm build` first (props come from the
 * emitted .d.ts), as the generator does.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { colorValueProblem } from "../../scripts/design-system/color.js";
import {
  diff,
  generate,
  generateAll,
  type Output,
  write,
} from "../../scripts/design-system/index.js";
import { listComponents } from "../../scripts/design-system/sources.js";

const FIXED = new Date("2026-01-01T00:00:00Z");
let first: Output;
let skills: Output;

beforeAll(async () => {
  ({ output: first, skills } = await generateAll(undefined, FIXED));
}, 180_000);

describe("design-system output", () => {
  it("covers every component in src/components", () => {
    const dirs = listComponents();
    expect(dirs.length).toBeGreaterThan(60);
    for (const dir of dirs) {
      expect(first.has(`components/${dir}.md`), dir).toBe(true);
      expect(first.has(`recipes/${dir}.html`), dir).toBe(true);
    }
    const header =
      (first.get("project/components/bundle.js") ?? "").split("\n")[0] ?? "";
    const manifest = JSON.parse(
      header.replace(/^\/\* @ds-bundle: /, "").replace(/ \*\/$/, ""),
    );
    expect(manifest.format).toBe(4);
    expect(manifest.namespace).toBe("UiAtoms");
    expect(manifest.components).toHaveLength(dirs.length);
    for (const { name } of manifest.components) {
      expect(first.has(`project/components/${name}/README.md`), name).toBe(
        true,
      );
      expect(
        first.get(`project/components/${name}/preview.html`),
        name,
      ).toMatch(/^<!-- @dsCard group="Components" height=\d+ -->\n/);
    }
  });

  it("stays inside the artifact format's limits", () => {
    const project = [...first].filter(([p]) => p.startsWith("project/"));
    expect(project.length).toBeLessThanOrEqual(4080);
    const bytes = (s: string) => Buffer.byteLength(s);
    for (const [path, content] of project) {
      expect(bytes(content), path).toBeLessThan(15 * 1024 * 1024);
      expect(
        path.split("/").some((part) => part.startsWith(".")),
        path,
      ).toBe(false);
      if (path.endsWith("/preview.html"))
        expect(bytes(content), path).toBeLessThanOrEqual(256 * 1024);
      if (/^project\/components\/[^/]+\/README\.md$/.test(path))
        expect(bytes(content), path).toBeLessThanOrEqual(64 * 1024);
    }
    for (const file of ["bundle.js", "lib/react.js", "lib/react-dom.js"]) {
      const code = first.get(`project/components/${file}`) ?? "";
      expect(code.length, file).toBeGreaterThan(0);
      expect(code.includes("</script"), file).toBe(false);
      expect(code.includes("<!--"), file).toBe(false);
      expect(/^\s*import\s/m.test(code), file).toBe(false);
    }
    expect(
      bytes(first.get("project/components/bundle.js") ?? ""),
    ).toBeLessThanOrEqual(6 * 1024 * 1024);
    expect(
      bytes(first.get("project/components/bundle.css") ?? ""),
    ).toBeLessThanOrEqual(2 * 1024 * 1024);
  });

  it("writes tokens.json in the list shape with literal colours only", () => {
    const tokens = JSON.parse(first.get("project/tokens.json") ?? "{}");
    expect(tokens.color.themes[0].id).toBe("tilli-light");
    expect(tokens.color.themes.length).toBeLessThanOrEqual(8);
    const names = new Set<string>();
    for (const family of ["color", "spacing", "radius", "shadow"]) {
      expect(Array.isArray(tokens[family].tokens), family).toBe(true);
      for (const token of tokens[family].tokens) {
        expect(token.name).toMatch(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/);
        expect(names.has(token.name), token.name).toBe(false);
        names.add(token.name);
        expect((token.usage ?? "").length).toBeLessThanOrEqual(1000);
      }
    }
    for (const token of tokens.color.tokens)
      for (const [theme, value] of Object.entries(token.value))
        expect(
          colorValueProblem(value as string),
          `${token.name} ${theme}`,
        ).toBeUndefined();
    expect(first.get("project/tokens.css")?.split("\n")[0]).toBe(
      "/* tilli ui-atoms — generated from tokens.json */",
    );
  });

  it("is deterministic", async () => {
    const second = await generate(undefined, FIXED);
    expect([...second.keys()]).toEqual([...first.keys()]);
    for (const [path, content] of first)
      expect(second.get(path) === content, path).toBe(true);
  }, 180_000);

  it("--check reports changed, missing and stale files", () => {
    const dir = mkdtempSync(join(tmpdir(), "design-system-"));
    const small: Output = new Map([
      ["README.md", "a\n"],
      ["components/button.md", "b\n"],
    ]);
    expect(diff(small, dir)).toEqual({
      changed: [],
      missing: ["README.md", "components/button.md"],
      extra: [],
    });
    write(small, dir);
    expect(diff(small, dir)).toEqual({ changed: [], missing: [], extra: [] });
    writeFileSync(join(dir, "README.md"), "edited by hand\n");
    writeFileSync(join(dir, "old.md"), "left behind\n");
    expect(diff(small, dir)).toEqual({
      changed: ["README.md"],
      missing: [],
      extra: ["old.md"],
    });
    write(small, dir);
    expect(readFileSync(join(dir, "README.md"), "utf8")).toBe("a\n");
    expect(diff(small, dir)).toEqual({ changed: [], missing: [], extra: [] });
  });
});

describe("the skill shipped in the package", () => {
  const page = () => skills.get("ui-atoms/SKILL.md") ?? "";

  it("has a page for every component and nothing outside the skill folder", () => {
    for (const dir of listComponents())
      expect(skills.has(`ui-atoms/references/components/${dir}.md`), dir).toBe(
        true,
      );
    for (const path of skills.keys()) expect(path).toMatch(/^ui-atoms\//);
  });

  it("carries the frontmatter agents and TanStack Intent read", () => {
    const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(page())?.[1] ?? "";
    // The name must be the folder's, and the version the package's own.
    expect(frontmatter).toMatch(/^name: ui-atoms$/m);
    const description = JSON.parse(
      /^description: (".*")$/m.exec(frontmatter)?.[1] ?? '""',
    ) as string;
    expect(description.length).toBeGreaterThan(0);
    expect(description.length).toBeLessThanOrEqual(1024);
    const pkg = JSON.parse(
      readFileSync(
        join(import.meta.dirname, "../../packages/ui-atoms/package.json"),
        "utf8",
      ),
    ) as { name: string; version: string; files: string[]; keywords: string[] };
    expect(frontmatter).toContain(`  library: "${pkg.name}"`);
    expect(frontmatter).toContain(`  library_version: "${pkg.version}"`);
    expect(pkg.files).toContain("skills");
    expect(pkg.keywords).toContain("tanstack-intent");
  });

  it("links only to files inside the skill, by relative path", () => {
    // A copy in .claude/skills/ must still resolve every link from SKILL.md.
    const links = [...page().matchAll(/\]\(([^)]+)\)/g)].map(
      (m) => m[1] as string,
    );
    expect(links.length).toBeGreaterThan(60);
    for (const link of links) {
      expect(link, link).not.toMatch(/^([a-z]+:|\/|\.\.)/);
      const target = `ui-atoms/${link}`;
      expect(
        link.endsWith("/")
          ? [...skills.keys()].some((p) => p.startsWith(target))
          : skills.has(target),
        link,
      ).toBe(true);
    }
  });

  it("states imports, options and token values in code blocks", () => {
    // Indexers that keep code blocks and drop tables (Context7) must still get these.
    const button = skills.get("ui-atoms/references/components/button.md") ?? "";
    expect(button).toContain(
      'import { Button } from "@tilli.dev/ui-atoms/button";',
    );
    expect(button).toContain("// Unstyled parts, same entry: ButtonPrimitive");
    expect(button).toMatch(/\/\/ {3}variant: .*"brand".*, default "default"/);
    const dialog = skills.get("ui-atoms/references/components/dialog.md") ?? "";
    expect(dialog).toMatch(
      /\/\/ {3}bottomStickOnMobile: false \| true, default true/,
    );
    const tokens = skills.get("ui-atoms/references/tokens.md") ?? "";
    for (const theme of ["tilli", "neutral", "nudge", "beacon"])
      for (const set of ["light", "dark", "contrast-light", "contrast-dark"])
        expect(tokens).toContain(`@utility theme-${theme}-${set} {`);
    expect(tokens).toMatch(
      /^ {2}--background: oklch\([^)]+\); \/\* #[0-9a-f]{6} \*\/$/m,
    );
  });

  it("leaves out what only the static and one-page routes use", () => {
    for (const [path, content] of skills) {
      expect(content.includes("```html"), path).toBe(false);
      expect(content.includes("window.UiAtoms"), path).toBe(false);
      expect(/\]\(\.\.\/recipes\//.test(content), path).toBe(false);
    }
  });
});
