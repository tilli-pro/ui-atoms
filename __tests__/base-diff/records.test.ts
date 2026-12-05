import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "../../scripts/base-diff/base-diff.js";
import { analyse, loadEnv } from "../../scripts/base-diff/pipeline.js";
import {
  INDEX,
  RECORD_DIR,
  recordPath,
  serialise,
} from "../../scripts/base-diff/records.js";
import { loadTargets, ROOT } from "../../scripts/base-diff/targets.js";
import { diffLines, measure } from "../../scripts/base-diff/text-diff.js";

const TIMESTAMP = /\d{4}-\d{2}-\d{2}T/;
const temps: string[] = [];
function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), "base-diff-"));
  temps.push(dir);
  return dir;
}
afterEach(() => {
  for (const dir of temps.splice(0))
    rmSync(dir, { recursive: true, force: true });
});

describe("targets", () => {
  it("pairs every locked base with our file and lists components without one", () => {
    const { targets, noBase } = loadTargets();
    const ids = targets.map((t) => `${t.source}/${t.id}`);
    expect(ids).toContain("coss/toolbar");
    expect(ids).toContain("coss/chat/hooks/use-chat-scroll");
    expect(ids).toContain("coss/hooks/use-media-query");
    expect(ids).toContain("shadcn/resizable");
    expect(noBase.map((n) => n.component)).toContain("stepper");
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("determinism", () => {
  it("builds byte-identical records on every run, with no absolute paths", async () => {
    const env = loadEnv();
    const { targets } = loadTargets();
    const picked = ["tabs", "chat/chat-bubble", "carousel"].map((id) => {
      const target = targets.find((t) => t.id === id);
      if (!target) throw new Error(`no target ${id}`);
      return target;
    });
    const once = (target: (typeof picked)[number]) =>
      analyse(target, env).then((x) =>
        serialise(x.record, recordPath(target), ROOT),
      );
    const runs = await Promise.all(
      picked.map((t) => Promise.all([once(t), once(t)])),
    );
    for (const [a, b] of runs) {
      expect(a).toBe(b);
      expect(a).not.toContain(ROOT);
      expect(a).not.toMatch(TIMESTAMP);
    }
  });

  it("digests the changed lines, not their positions", () => {
    const a = ["x", "y", "z"];
    const b = ["x", "y2", "z"];
    const shifted = ["pad", "x", "y", "z"];
    const shiftedB = ["pad", "x", "y2", "z"];
    expect(measure(diffLines(a, b))).toEqual(
      measure(diffLines(shifted, shiftedB)),
    );
    expect(measure(diffLines(a, b))).toMatchObject({ added: 1, removed: 1 });
  });
});

describe("--write / --check", () => {
  it("fails, naming the record, when a committed record is stale, missing or orphaned", async () => {
    const dir = scratch();
    const lines: string[] = [];
    const log = (l: string) => lines.push(l);
    expect(await run(["--write"], { recordsRoot: dir, log })).toBe(0);
    expect(await run(["--check"], { recordsRoot: dir, log })).toBe(0);

    const toolbar = join(dir, RECORD_DIR, "coss", "toolbar.json");
    const record = JSON.parse(readFileSync(toolbar, "utf8"));
    record.slots.toolbar.added = [];
    writeFileSync(toolbar, `${JSON.stringify(record, null, 2)}\n`);
    rmSync(join(dir, RECORD_DIR, "coss", "kbd.json"));
    cpSync(join(dir, INDEX), join(dir, RECORD_DIR, "coss", "gone.json"));

    lines.length = 0;
    expect(await run(["--check"], { recordsRoot: dir, log })).toBe(1);
    expect(lines).toContain(
      "base-diff: stale: scripts/base-diff/divergences/coss/toolbar.json",
    );
    expect(lines).toContain(
      "base-diff: missing: scripts/base-diff/divergences/coss/kbd.json",
    );
    expect(lines).toContain(
      "base-diff: orphaned: scripts/base-diff/divergences/coss/gone.json",
    );

    expect(await run(["--write"], { recordsRoot: dir, log })).toBe(0);
    expect(await run(["--check"], { recordsRoot: dir, log })).toBe(0);
  }, 120_000);
});

describe("CI", () => {
  it("runs the record check in the required job, next to the offline base checks", () => {
    const ci = readFileSync(
      join(ROOT, ".github", "workflows", "ci.yml"),
      "utf8",
    );
    const verify = ci.slice(
      ci.indexOf("  verify:"),
      ci.indexOf("  commitlint:"),
    );
    expect(verify).toContain("- run: pnpm base-diff --check");
    expect(verify.indexOf("pnpm base-diff --check")).toBeGreaterThan(
      verify.indexOf("pnpm fetch-coss --check --offline"),
    );
  });
});
