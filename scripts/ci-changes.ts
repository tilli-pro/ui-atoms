#!/usr/bin/env node
/**
 * Which of CI's expensive jobs a set of changed files needs. `.github/workflows/ci.yml`
 * pipes `git diff --name-only` in and reads `<name>=true|false` lines out; it runs under
 * plain `node` (type stripping) before anything is installed, so it imports nothing but
 * Node and uses no syntax that needs compiling.
 *
 * The lists name what can change the result of a job, not what cannot: a path nobody
 * listed skips the job on the pull request, and the push to `main` that follows a merge
 * always runs everything, so a gap here is caught there instead of going unnoticed.
 *
 * `verify` has no entry. Its content scan, lint, generated-copy checks and repository
 * tests read every tracked file, so there is no change it does not cover; only its
 * packaging steps (`pack`) depend on a subset.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** Files that reconfigure every job: dependencies, the toolchain, CI itself. */
const EVERYTHING: readonly RegExp[] = [
  /^package\.json$/,
  /^pnpm-lock\.yaml$/,
  /^pnpm-workspace\.yaml$/,
  /^turbo\.json$/,
  /^tsconfig[^/]*\.json$/,
  /^\.tool-versions$/,
  /^\.npmrc$/,
  /^\.github\/workflows\/ci\.yml$/,
  /^scripts\/ci-changes\.ts$/,
];

/** Inside the packages, files no browser or tarball check reads. */
const PACKAGE_NOISE: readonly RegExp[] = [
  // The generated agent skill: markdown, checked by `pnpm design-system --check`.
  /^packages\/ui-atoms\/skills\//,
  /^packages\/[^/]+\/CHANGELOG\.md$/,
];
/** Unit tests run in `verify`; they change no story and no screenshot. */
const UNIT_TESTS = /^packages\/(ui-atoms|themes)\/__tests__\//;

const matches = (file: string, patterns: readonly RegExp[]) =>
  patterns.some((re) => re.test(file));

export const JOBS = {
  /** The Storybook interaction tests, the playground's tests and the icons' tests. */
  stories: (file: string) =>
    /^apps\/(storybook|playground)\//.test(file) ||
    (/^packages\//.test(file) &&
      !matches(file, PACKAGE_NOISE) &&
      !UNIT_TESTS.test(file)),
  /** The screenshot comparison of every story. */
  visual: (file: string) =>
    /^apps\/storybook\//.test(file) ||
    (/^packages\/(ui-atoms|themes)\//.test(file) &&
      !matches(file, PACKAGE_NOISE) &&
      !UNIT_TESTS.test(file) &&
      !/\.md$/.test(file)),
  /** publint, attw and the pack smoke: what the published tarballs contain. */
  pack: (file: string) =>
    /^packages\/(ui-atoms|themes)\//.test(file) ||
    /^(LICENSE|THIRD-PARTY-NOTICES\.md)$/.test(file) ||
    /^scripts\/pack-smoke\.sh$/.test(file),
} as const;

export type Job = keyof typeof JOBS;

/** `null` means the change set is unknown: run everything. */
export function classify(
  files: readonly string[] | null,
): Record<Job, boolean> {
  const all = files === null || files.some((f) => matches(f, EVERYTHING));
  const out = {} as Record<Job, boolean>;
  for (const job of Object.keys(JOBS) as Job[])
    out[job] = all || (files ?? []).some((f) => JOBS[job](f));
  return out;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
) {
  // `--all`: an event with no base to compare with (a push to main, a manual run).
  const files = process.argv.includes("--all")
    ? null
    : readFileSync(0, "utf8").split("\n").filter(Boolean);
  for (const [job, needed] of Object.entries(classify(files)))
    console.log(`${job}=${needed}`);
}
