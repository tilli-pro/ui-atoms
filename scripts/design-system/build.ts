/**
 * The esbuild builds behind the design system: the IIFE component bundle, the React 19
 * runtime as classic scripts, the per-component preview scripts compiled from the Storybook
 * stories, and the "probe" bundle that runs the components and stories in jsdom.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import * as esbuild from "esbuild";
import { COMPONENTS_SRC, NAMESPACE, PKG_SRC, ROOT, STORIES } from "./paths.js";

const REACT_SPECIFIERS = [
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react-dom",
  "react-dom/client",
] as const;

/** `react` and friends read from `window.React` / `window.ReactDOM`; the JSX runtime is a
 *  shim over `createElement`, as the artifact format asks. */
function reactGlobalsPlugin(): esbuild.Plugin {
  return {
    name: "react-globals",
    setup(build) {
      const filter = new RegExp(
        `^(${REACT_SPECIFIERS.map((s) => s.replace(/[/]/g, "\\/")).join("|")})$`,
      );
      build.onResolve({ filter }, (args) => ({
        path: args.path,
        namespace: "react-global",
      }));
      build.onLoad({ filter: /.*/, namespace: "react-global" }, (args) => {
        if (args.path.startsWith("react-dom"))
          return {
            contents: "module.exports = window.ReactDOM;",
            loader: "js",
          };
        if (args.path.includes("jsx"))
          return {
            contents: [
              "var R = window.React;",
              "exports.Fragment = R.Fragment;",
              "exports.jsx = exports.jsxs = exports.jsxDEV = function (type, props, key) {",
              "  return R.createElement(type, key === undefined ? props : Object.assign({}, props, { key: key }));",
              "};",
            ].join("\n"),
            loader: "js",
          };
        return { contents: "module.exports = window.React;", loader: "js" };
      });
    },
  };
}

/** `@tilli.dev/ui-atoms/<x>` → the working-tree source, so the output reflects `src/`. */
function uiAtomsSourcePlugin(): esbuild.Plugin {
  return {
    name: "ui-atoms-source",
    setup(build) {
      build.onResolve({ filter: /^@tilli\.dev\/ui-atoms\// }, (args) => {
        const sub = args.path.slice("@tilli.dev/ui-atoms/".length);
        const candidates = [
          join(COMPONENTS_SRC, sub, "index.tsx"),
          join(PKG_SRC, sub, "index.ts"),
          join(PKG_SRC, `${sub}.ts`),
        ];
        const hit = candidates.find((c) => existsSync(c));
        if (!hit) return { errors: [{ text: `unknown subpath ${args.path}` }] };
        return { path: hit };
      });
    },
  };
}

/** In a preview script, the package and Base UI come from the bundle already on the page. */
function uiAtomsGlobalPlugin(): esbuild.Plugin {
  return {
    name: "ui-atoms-global",
    setup(build) {
      build.onResolve({ filter: /^@tilli\.dev\/ui-atoms\// }, (args) => ({
        path: args.path,
        namespace: "ui-atoms-global",
      }));
      build.onResolve({ filter: /^@base-ui\/react(\/.*)?$/ }, (args) => ({
        path: args.path,
        namespace: "base-ui-global",
      }));
      build.onLoad({ filter: /.*/, namespace: "ui-atoms-global" }, () => ({
        contents: `module.exports = window.${NAMESPACE};`,
        loader: "js",
      }));
      build.onLoad({ filter: /.*/, namespace: "base-ui-global" }, () => ({
        contents: `module.exports = window.${NAMESPACE}.BaseUI;`,
        loader: "js",
      }));
    },
  };
}

/** Every name the stories import from `storybook/test`. */
function storybookTestNames(): string[] {
  const names = new Set<string>();
  for (const file of readdirSync(STORIES))
    for (const m of readFileSync(join(STORIES, file), "utf8").matchAll(
      /import\s*\{([^}]*)\}\s*from\s*"storybook\/test"/g,
    ))
      for (const n of (m[1] as string).split(","))
        if (n.trim()) names.add(n.trim().replace(/^type\s+/, ""));
  return [...names].sort();
}

/** `storybook/test` is only used by `play` functions and `fn()` args; neither runs here. */
function storybookTestShimPlugin(): esbuild.Plugin {
  return {
    name: "storybook-test-shim",
    setup(build) {
      build.onResolve({ filter: /^storybook\/test$/ }, () => ({
        path: "storybook/test",
        namespace: "sb-test-shim",
      }));
      build.onLoad({ filter: /.*/, namespace: "sb-test-shim" }, () => ({
        contents: [
          "export function fn(impl) { var f = function () { return impl ? impl.apply(this, arguments) : undefined; }; f.mockName = function () { return f; }; return f; }",
          "export var expect = function () { throw new Error('play functions do not run here'); };",
          "export var userEvent = {}; export var within = function () { return {}; };",
          "export var waitFor = function () {}; export var screen = {};",
          // Anything else a story imports for its play function: inert placeholders.
          ...storybookTestNames()
            .filter(
              (n) =>
                ![
                  "fn",
                  "expect",
                  "userEvent",
                  "within",
                  "waitFor",
                  "screen",
                ].includes(n),
            )
            .map((n) => `export var ${n} = {};`),
        ].join("\n"),
        loader: "js",
      }));
    },
  };
}

/** Records every `cva()` config on the function it returns, so the probe can read the
 *  variants, options, defaults and class sets back at runtime. */
function cvaRecorderPlugin(): esbuild.Plugin {
  return {
    name: "cva-recorder",
    setup(build) {
      build.onResolve({ filter: /^cva$/ }, (args) => {
        if (args.namespace === "cva-recorder") return;
        return {
          path: "cva",
          namespace: "cva-recorder",
          pluginData: args.resolveDir,
        };
      });
      build.onLoad(
        { filter: /.*/, namespace: "cva-recorder" },
        async (args) => {
          const real = await build.resolve("cva", {
            kind: "import-statement",
            resolveDir: (args.pluginData as string) ?? PKG_SRC,
          });
          return {
            contents: [
              `import * as real from ${JSON.stringify(real.path)};`,
              `export * from ${JSON.stringify(real.path)};`,
              "export function cva(config) { var fn = real.cva(config); try { Object.defineProperty(fn, '__dsConfig', { value: config }); } catch (e) {} return fn; }",
            ].join("\n"),
            loader: "js",
            resolveDir: PKG_SRC,
          };
        },
      );
    },
  };
}

const COMMON: esbuild.BuildOptions = {
  bundle: true,
  write: false,
  logLevel: "silent",
  jsx: "automatic",
  target: "es2022",
  charset: "utf8",
  legalComments: "none",
  absWorkingDir: ROOT,
};

/** Text of a single-file esbuild result. */
function only(result: esbuild.BuildResult): string {
  const file = result.outputFiles?.[0];
  if (!file) throw new Error("esbuild produced no output");
  return file.text;
}

const rel = (p: string) => relative(ROOT, p).split("\\").join("/");

export interface ProbeInput {
  components: string[];
  /** story module path, keyed by an id */
  stories: Record<string, string>;
}

/**
 * One IIFE that exposes every component module, every story module, React and the client
 * renderer on `window.__probe`. Development React, so `act()` exists.
 */
export async function buildProbe(input: ProbeInput): Promise<string> {
  const lines: string[] = [
    'import * as React from "react";',
    'import * as ReactDOMClient from "react-dom/client";',
    `import * as utils from ${JSON.stringify(join(PKG_SRC, "utils.ts"))};`,
  ];
  const mods: string[] = [];
  input.components.forEach((name, i) => {
    lines.push(
      `import * as m${i} from ${JSON.stringify(join(COMPONENTS_SRC, name, "index.tsx"))};`,
    );
    mods.push(`${JSON.stringify(name)}: m${i}`);
  });
  const stories: string[] = [];
  Object.entries(input.stories).forEach(([id, path], i) => {
    lines.push(`import * as s${i} from ${JSON.stringify(path)};`);
    stories.push(`${JSON.stringify(id)}: s${i}`);
  });
  lines.push(
    `window.__probe = { React, ReactDOMClient, utils, modules: { ${mods.join(", ")} }, stories: { ${stories.join(", ")} } };`,
  );
  const result = await esbuild.build({
    ...COMMON,
    stdin: {
      contents: lines.join("\n"),
      resolveDir: STORIES,
      loader: "tsx",
      sourcefile: "probe-entry.tsx",
    },
    format: "iife",
    platform: "browser",
    define: { "process.env.NODE_ENV": '"development"' },
    plugins: [
      uiAtomsSourcePlugin(),
      storybookTestShimPlugin(),
      cvaRecorderPlugin(),
    ],
  });
  return only(result);
}

export interface BundleResult {
  code: string;
  /** npm packages (name@version → absolute dir) whose code is in the bundle */
  packages: Map<string, string>;
}

/** Walks up from a bundled input to the package.json that owns it. */
function owningPackages(metafile: esbuild.Metafile): Map<string, string> {
  const found = new Map<string, string>();
  for (const input of Object.keys(metafile.inputs)) {
    if (!input.includes("node_modules")) continue;
    let dir = dirname(join(ROOT, input));
    while (dir.includes("node_modules")) {
      const pj = join(dir, "package.json");
      if (existsSync(pj)) {
        const pkg = JSON.parse(readFileSync(pj, "utf8")) as {
          name?: string;
          version?: string;
        };
        if (pkg.name && pkg.version) {
          found.set(`${pkg.name}@${pkg.version}`, dir);
          break;
        }
      }
      dir = dirname(dir);
    }
  }
  return new Map([...found].sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * The component bundle: ONE classic script that reads `window.React` / `window.ReactDOM`
 * and assigns `window.UiAtoms`. `exportsByModule` names every export to re-export, so a
 * name defined by two modules is a build error instead of a silent drop.
 */
export async function buildComponentBundle(
  exportsByModule: { path: string; names: string[] }[],
  banner: string,
): Promise<BundleResult> {
  const lines = exportsByModule.map(
    (m) => `export { ${m.names.join(", ")} } from ${JSON.stringify(m.path)};`,
  );
  lines.push('export * as BaseUI from "@base-ui/react";');
  const result = await esbuild.build({
    ...COMMON,
    stdin: {
      contents: lines.join("\n"),
      resolveDir: PKG_SRC,
      loader: "ts",
      sourcefile: "bundle-entry.ts",
    },
    format: "iife",
    globalName: `__${NAMESPACE}`,
    platform: "browser",
    minify: true,
    metafile: true,
    define: { "process.env.NODE_ENV": '"production"' },
    banner: { js: banner },
    footer: { js: `window.${NAMESPACE} = __${NAMESPACE};` },
    plugins: [reactGlobalsPlugin()],
  });
  return {
    code: only(result),
    packages: owningPackages(result.metafile as esbuild.Metafile),
  };
}

/** React and ReactDOM 19 as classic scripts assigning `window.React` / `window.ReactDOM`
 *  (React 19 ships no UMD build, so these are built from the installed packages). */
export async function buildReactLibs(): Promise<{
  react: string;
  reactDom: string;
  packages: Map<string, string>;
}> {
  const reactResult = await esbuild.build({
    ...COMMON,
    stdin: {
      contents: 'import * as React from "react"; window.React = React;',
      resolveDir: PKG_SRC,
      loader: "js",
      sourcefile: "react-lib.js",
    },
    format: "iife",
    platform: "browser",
    minify: true,
    metafile: true,
    legalComments: "inline",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const domResult = await esbuild.build({
    ...COMMON,
    stdin: {
      contents: [
        'import * as ReactDOM from "react-dom";',
        'import * as ReactDOMClient from "react-dom/client";',
        "window.ReactDOM = Object.assign({}, ReactDOM, ReactDOMClient);",
      ].join("\n"),
      resolveDir: PKG_SRC,
      loader: "js",
      sourcefile: "react-dom-lib.js",
    },
    format: "iife",
    platform: "browser",
    minify: true,
    metafile: true,
    legalComments: "inline",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "react-external",
        setup(build) {
          build.onResolve({ filter: /^react$/ }, () => ({
            path: "react",
            namespace: "react-global",
          }));
          build.onLoad({ filter: /.*/, namespace: "react-global" }, () => ({
            contents: "module.exports = window.React;",
            loader: "js",
          }));
        },
      },
    ],
  });
  const packages = new Map([
    ...owningPackages(reactResult.metafile as esbuild.Metafile),
    ...owningPackages(domResult.metafile as esbuild.Metafile),
  ]);
  return { react: only(reactResult), reactDom: only(domResult), packages };
}

/**
 * A component's story modules compiled for a preview page: the package and Base UI come
 * from `window.UiAtoms`, React from `window.React`. Assigns `window.__dsStories[id]`.
 */
export async function buildPreviewStories(
  storyFiles: Record<string, string>,
): Promise<string> {
  const lines: string[] = [];
  const entries: string[] = [];
  Object.entries(storyFiles).forEach(([id, path], i) => {
    lines.push(`import * as s${i} from ${JSON.stringify(path)};`);
    entries.push(`${JSON.stringify(id)}: s${i}`);
  });
  lines.push(`window.__dsStories = { ${entries.join(", ")} };`);
  const result = await esbuild.build({
    ...COMMON,
    stdin: {
      contents: lines.join("\n"),
      resolveDir: STORIES,
      loader: "tsx",
      sourcefile: "preview-entry.tsx",
    },
    format: "iife",
    platform: "browser",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      uiAtomsGlobalPlugin(),
      reactGlobalsPlugin(),
      storybookTestShimPlugin(),
    ],
  });
  return only(result);
}

/** Checks a script for sequences that would end or escape an inline `<script>`, and
 *  rewrites the ones inside string literals to equivalent escapes. */
export function inlineSafe(code: string, label: string): string {
  const out = code
    .replace(/<\/script/gi, "<\\/script")
    .replace(/<!--/g, "\\x3C!--");
  if (/<\/script/i.test(out) || out.includes("<!--"))
    throw new Error(`${label}: cannot be inlined safely`);
  return out;
}

export { rel };
