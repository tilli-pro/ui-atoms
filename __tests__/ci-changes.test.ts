import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { classify } from "../scripts/ci-changes.js";

const workflow = readFileSync(
  resolve(import.meta.dirname, "../.github/workflows/ci.yml"),
  "utf8",
);
/** The text of one job, from its key to the next job's. */
const job = (name: string) =>
  new RegExp(
    `^  ${name}:\\n([\\s\\S]*?)(?=^  [a-z-]+:\\n|(?![\\s\\S]))`,
    "m",
  ).exec(workflow)?.[1] ?? "";

const NONE = { pack: false, stories: false, visual: false };
const ALL = { pack: true, stories: true, visual: true };

describe("ci-changes", () => {
  it("skips the browser jobs and the pack steps for docs and repository metadata", () => {
    expect(
      classify([
        "CONTRIBUTING.md",
        "context7.json",
        ".changeset/some-change.md",
        ".github/workflows/pages.yml",
        "design-system/README.md",
        "scripts/design-system/skill.ts",
        "__tests__/design-system/output.test.ts",
      ]),
    ).toEqual(NONE);
  });

  it("runs everything for a component, a theme or a story", () => {
    expect(
      classify(["packages/ui-atoms/src/components/button/index.tsx"]),
    ).toEqual(ALL);
    expect(classify(["packages/themes/src/tilli/tokens.css"])).toEqual(ALL);
    expect(classify(["apps/storybook/src/stories/button.stories.tsx"])).toEqual(
      { pack: false, stories: true, visual: true },
    );
  });

  it("runs everything when dependencies, the toolchain or CI itself change", () => {
    for (const file of [
      "pnpm-lock.yaml",
      "pnpm-workspace.yaml",
      "package.json",
      "turbo.json",
      ".tool-versions",
      ".github/workflows/ci.yml",
      "scripts/ci-changes.ts",
    ])
      expect(classify(["README.md", file]), file).toEqual(ALL);
  });

  it("runs everything when the change set is unknown", () => {
    expect(classify(null)).toEqual(ALL);
  });

  it("keeps the generated skill and unit tests out of the browser jobs", () => {
    // Both still reach the tarball checks: the skill is published, and the pack smoke
    // asserts no test file is.
    expect(
      classify([
        "packages/ui-atoms/skills/ui-atoms/SKILL.md",
        "packages/ui-atoms/__tests__/utils.test.ts",
        "packages/ui-atoms/CHANGELOG.md",
      ]),
    ).toEqual({ pack: true, stories: false, visual: false });
  });

  it("sends the playground and the icons to the story job only", () => {
    const only = { pack: false, stories: true, visual: false };
    expect(classify(["apps/playground/src/routes.tsx"])).toEqual(only);
    expect(classify(["packages/icons/src/index.ts"])).toEqual(only);
  });
});

describe("ci.yml path filtering", () => {
  it("gates the browser jobs on the classifier, and fails open", () => {
    // `!= 'false'` and not `== 'true'`: a `changes` job that failed has empty outputs,
    // and an empty output must run the job, not let a required check pass by skipping.
    expect(job("storybook")).toContain(
      "if: ${{ !cancelled() && needs.changes.outputs.stories != 'false' }}",
    );
    expect(job("visual")).toContain(
      "if: ${{ !cancelled() && needs.changes.outputs.visual != 'false' }}",
    );
    for (const name of ["verify", "storybook", "visual"])
      expect(job(name), name).toContain("needs: changes");
  });

  it("never skips verify, only its packaging steps", () => {
    expect(job("verify")).toContain("if: ${{ !cancelled() }}");
    expect(job("verify")).toContain(
      "PACK: ${{ needs.changes.outputs.pack != 'false' }}",
    );
    expect(job("verify").match(/if: env\.PACK == 'true'/g)).toHaveLength(3);
  });

  it("filters at the job, not the workflow", () => {
    // A workflow-level `paths` filter leaves required checks pending forever.
    expect(workflow).not.toMatch(/^\s+paths(-ignore)?:/m);
  });
});
