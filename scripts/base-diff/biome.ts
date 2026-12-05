/**
 * The last normalisation step for both sides: Biome, with the repository's own
 * configuration, formatting and running its assists (organise imports, sorted JSX
 * attributes and properties). The linter is off: lint fixes change code, and the point
 * is to put both sides into one form, not to repair either.
 *
 * The source goes through stdin with `--stdin-file-path` set to OUR file's path, so the
 * overrides that apply to our file apply to the base too, and nothing is written to disk.
 */
import { spawn } from "node:child_process";
import { join } from "node:path";
import { ROOT } from "./targets.js";

const BIOME = join(ROOT, "node_modules", ".bin", "biome");

export function biomeFormat(
  code: string,
  virtualPath: string,
  root: string = ROOT,
): Promise<string> {
  return biome(
    ["check", "--write", "--linter-enabled=false"],
    code,
    virtualPath,
    root,
  );
}

/**
 * Lint rules from the repository's Biome configuration whose fix our tree has applied
 * everywhere (`biome lint packages/ui-atoms/src` reports none of them), so a base that
 * still trips them differs from house shape by that fix alone:
 *  - style/noImplicitBoolean          `<ScrollArea scrollFade>` → `scrollFade={true}`
 *  - complexity/useSimplifiedLogicExpression  `!a && !b` → `!(a || b)`
 *  - the Tailwind class rules below: Tailwind 4 names, then the shared sort order
 * Applied to the base only, before formatting.
 */
export const TAILWIND_NAME_FIXES = [
  // `break-words` → `wrap-break-word`, `flex-shrink-0` → `shrink-0`, …
  "nursery/noTailwindLegacyUtilities",
  // `bg-[var(--x)]` → `bg-(--x)`
  "nursery/useTailwindVariablesShorthand",
] as const;

export const LINT_FIXES = [
  "style/noImplicitBoolean",
  "complexity/useSimplifiedLogicExpression",
  ...TAILWIND_NAME_FIXES,
  "nursery/useTailwindSortedClasses",
] as const;

/**
 * The base with every class spelled the Tailwind 4 way and nothing else changed. Our tree is
 * kept on those names by the linter, so a base that still says `break-words` where we say
 * `wrap-break-word` has the same class under an older name. The class comparison reads
 * this, not the raw bytes, so a rename is not recorded as a divergence.
 */
export function biomeTailwindNames(
  code: string,
  virtualPath: string,
  root: string = ROOT,
): Promise<string> {
  return biome(
    [
      "lint",
      "--write",
      "--unsafe",
      ...TAILWIND_NAME_FIXES.map((r) => `--only=${r}`),
    ],
    code,
    virtualPath,
    root,
  );
}

export function biomeLintFix(
  code: string,
  virtualPath: string,
  root: string = ROOT,
): Promise<string> {
  return biome(
    ["lint", "--write", "--unsafe", ...LINT_FIXES.map((r) => `--only=${r}`)],
    code,
    virtualPath,
    root,
  );
}

function biome(
  args: readonly string[],
  code: string,
  virtualPath: string,
  root: string,
): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      BIOME,
      [...args, "--colors=off", `--stdin-file-path=${virtualPath}`],
      { cwd: root, stdio: ["pipe", "pipe", "pipe"] },
    );
    let out = "";
    let err = "";
    child.stdout.setEncoding("utf8").on("data", (d: string) => {
      out += d;
    });
    child.stderr.setEncoding("utf8").on("data", (d: string) => {
      err += d;
    });
    child.on("error", reject);
    child.on("close", (status) => {
      if (status === 0) resolvePromise(out);
      else
        reject(
          new Error(`biome failed on ${virtualPath} (exit ${status}):\n${err}`),
        );
    });
    child.stdin.end(code);
  });
}

/** Run `fn` over `items` with at most `limit` in flight; results keep input order. */
export async function pool<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < items.length) {
      const i = next++;
      // biome-ignore lint/performance/noAwaitInLoops: the loop is the concurrency limit; each worker runs its items in turn.
      results[i] = await fn(items[i] as T);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
}
