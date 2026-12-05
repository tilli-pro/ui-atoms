/**
 * Collects everything the writers need into one model: the component inventory with its
 * exports, parts, slots, variants, props and stories; the token tables; the docs excerpts.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildProbe } from "./build.js";
import { type DeclInfo, readDeclarations } from "./dts.js";
import {
  BRAND_ASSETS,
  PAGES_STYLES,
  PKG,
  PKG_DIST,
  PKG_SRC,
  STORIES,
} from "./paths.js";
import {
  type ExportRecord,
  POPUP_COMPONENTS,
  type ProbeResult,
  runProbe,
} from "./probe.js";
import {
  listComponents,
  readDivergences,
  readOptionalPeers,
  readSource,
  type SourceInfo,
} from "./sources.js";
import { listStoryFiles, readStoryFile, type StoryFile } from "./stories.js";
import { readThemeTables, type ThemeTables } from "./tokens.js";

export interface Part {
  /** the styled export */
  name: string;
  primitive?: string;
  variants?: string;
  aliases: string[];
  doc?: string;
  props?: DeclInfo["props"];
  /** the data-slot this part renders, when the rendered stories show it on a matching element */
}

export interface Component {
  dir: string;
  /** PascalCase identifier: the matching export, else the directory in PascalCase */
  name: string;
  /** whether `name` is itself an export */
  nameIsExport: boolean;
  subpath: string;
  exports: ExportRecord[];
  /** non-component exports: hooks, contexts, functions, values */
  extras: ExportRecord[];
  types: string[];
  parts: Part[];
  decls: Map<string, DeclInfo>;
  source: SourceInfo;
  storyFiles: StoryFile[];
  renders: ProbeResult["stories"][string];
  slotsSeen: string[];
  /** README's reason when the component has no upstream counterpart */
  divergence?: string;
  optionalPeer?: string;
  popup: boolean;
  /** how the static markup behaves without React */
  staticMode: "complete" | "look-only";
}

export interface Model {
  version: string;
  themesVersion: string;
  components: Component[];
  tables: ThemeTables;
  probe: ProbeResult;
  otherStories: StoryFile[];
  fonts: { name: string; stack: string }[];
  fontsLink?: string;
  icons: string[];
  brandAssets: string[];
}

export const pascal = (dir: string) =>
  dir
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");

/** The public site's font stacks (apps/pages/src/styles.css) and its Google Fonts link. */
export function readSiteFonts(): {
  fonts: { name: string; stack: string }[];
  link?: string;
} {
  const css = readFileSync(PAGES_STYLES, "utf8");
  const fonts = [...css.matchAll(/--font-(header|body|mono):\s*([^;]+);/g)].map(
    (m) => ({
      name: m[1] as string,
      stack: (m[2] as string).trim(),
    }),
  );
  const html = readFileSync(
    join(PAGES_STYLES, "..", "..", "index.html"),
    "utf8",
  );
  const link = /href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/
    .exec(html)?.[1]
    ?.replace(/&amp;/g, "&");
  return link ? { fonts, link } : { fonts };
}

function lucideIcons(dirs: string[]): string[] {
  const names = new Set<string>();
  for (const dir of dirs)
    for (const file of readSource(dir).files) {
      const text = readFileSync(join(PKG_SRC, "components", dir, file), "utf8");
      for (const m of text.matchAll(
        /import\s*\{([^}]*)\}\s*from\s*"lucide-react"/g,
      ))
        for (const n of (m[1] as string).split(","))
          if (n.trim())
            names.add(
              n
                .trim()
                .replace(/^type\s+/, "")
                .split(/\s+as\s+/)[0] as string,
            );
    }
  return [...names].sort();
}

export async function collect(
  log: (s: string) => void = () => undefined,
): Promise<Model> {
  const dirs = listComponents();
  if (!existsSync(join(PKG_DIST, "components")))
    throw new Error(
      "packages/ui-atoms/dist is missing: run `pnpm build` first (the props come from its .d.ts files)",
    );
  const { byComponent, other } = listStoryFiles(dirs);
  const storyPaths: Record<string, string> = {};
  for (const files of byComponent.values())
    for (const id of files) storyPaths[id] = join(STORIES, `${id}.stories.tsx`);
  for (const id of other) storyPaths[id] = join(STORIES, `${id}.stories.tsx`);
  const storyFiles = new Map<string, StoryFile>();
  for (const id of Object.keys(storyPaths))
    storyFiles.set(id, readStoryFile(id));

  log("probe: bundling components and stories");
  const code = await buildProbe({ components: dirs, stories: storyPaths });
  const plan: Record<string, { id: string; exportNames: string[] }[]> = {};
  for (const dir of dirs)
    plan[dir] = (byComponent.get(dir) ?? []).map((id) => ({
      id,
      exportNames: (storyFiles.get(id) as StoryFile).stories.map((s) => s.name),
    }));
  for (const id of other)
    plan[`story:${id}`] = [
      {
        id,
        exportNames: (storyFiles.get(id) as StoryFile).stories.map(
          (s) => s.name,
        ),
      },
    ];
  log("probe: rendering every story in jsdom");
  const probe = await runProbe(code, plan);

  const divergences = readDivergences();
  const peers = readOptionalPeers();
  const components: Component[] = [];
  for (const dir of dirs) {
    const exports = probe.exports[dir] ?? [];
    const dtsPath = join(PKG_DIST, "components", dir, "index.d.ts");
    const { decls, exported, aliases } = readDeclarations(
      readFileSync(dtsPath, "utf8"),
    );
    const runtime = new Set(exports.map((e) => e.name));
    const types = exported.filter((n) => !runtime.has(n)).sort();
    const target = pascal(dir).toLowerCase().replace(/-/g, "");
    const match = exports.find((e) => e.name.toLowerCase() === target);
    const name = match?.name ?? pascal(dir);
    const parts: Part[] = [];
    const byName = new Map(exports.map((e) => [e.name, e]));
    const aliasOf = (n: string) => aliases.get(n);
    for (const e of exports) {
      if (
        e.kind !== "component" ||
        e.name.endsWith("Primitive") ||
        aliasOf(e.name)
      )
        continue;
      const part: Part = { name: e.name, aliases: [] };
      if (byName.has(`${e.name}Primitive`))
        part.primitive = `${e.name}Primitive`;
      const variantsName = `${e.name.charAt(0).toLowerCase()}${e.name.slice(1)}Variants`;
      if (byName.get(variantsName)?.kind === "variants")
        part.variants = variantsName;
      part.aliases = [...aliases]
        .filter(([, local]) => local === e.name)
        .map(([alias]) => alias);
      const decl = decls.get(e.name);
      if (decl?.doc) part.doc = decl.doc;
      if (decl?.props) part.props = decl.props;
      parts.push(part);
    }
    const extras = exports.filter(
      (e) =>
        !(
          (e.kind === "component" &&
            parts.some(
              (p) =>
                p.name === e.name ||
                p.primitive === e.name ||
                p.aliases.includes(e.name),
            )) ||
          (e.kind === "variants" && parts.some((p) => p.variants === e.name))
        ),
    );
    const source = readSource(dir);
    const files = (byComponent.get(dir) ?? []).map(
      (id) => storyFiles.get(id) as StoryFile,
    );
    const popup = POPUP_COMPONENTS.has(dir);
    const component: Component = {
      dir,
      name,
      nameIsExport: Boolean(match),
      subpath: `@tilli.dev/ui-atoms/${dir}`,
      exports,
      extras,
      types,
      parts,
      decls,
      source,
      storyFiles: files,
      renders: probe.stories[dir] ?? [],
      slotsSeen: probe.slotsSeen[dir] ?? [],
      popup,
      staticMode:
        source.baseUi.length || source.stateful || source.peers.length
          ? "look-only"
          : "complete",
    };
    const divergence = divergences.get(dir);
    if (divergence) component.divergence = divergence;
    const peer = peers.get(dir);
    if (peer) component.optionalPeer = peer;
    components.push(component);
  }

  const pkg = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8")) as {
    version: string;
  };
  const themesPkg = JSON.parse(
    readFileSync(join(PKG, "..", "themes", "package.json"), "utf8"),
  ) as { version: string };
  const site = readSiteFonts();
  const model: Model = {
    version: pkg.version,
    themesVersion: themesPkg.version,
    components,
    tables: readThemeTables(),
    probe,
    otherStories: other.map((id) => storyFiles.get(id) as StoryFile),
    fonts: site.fonts,
    icons: lucideIcons(dirs),
    brandAssets: [
      "icon.svg",
      "tilli-wordmark.svg",
      "tilli-wordmark-dark.svg",
    ].filter((f) => existsSync(join(BRAND_ASSETS, f))),
  };
  if (site.link) model.fontsLink = site.link;
  return model;
}
