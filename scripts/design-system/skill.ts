/**
 * The agent skill shipped inside the npm package, at `packages/ui-atoms/skills/ui-atoms/`.
 *
 * `design-system/` is read over the network or from a checkout of this repository. An agent
 * working in an app that only has the package installed has neither, so the same model is
 * written a second time into the package: a short `SKILL.md` (Agent Skills format, with the
 * `metadata` TanStack Intent reads) and the reference pages it links to, all by relative
 * path, so the folder still works after being copied into `.claude/skills/` or the like.
 *
 * The pages are the `package` audience of the reference writers: no static markup and no
 * bundle, which only matter outside a React app and are half of the reference's bytes.
 */
import { PACKAGE_NAME, THEMES_PACKAGE_NAME } from "./paths.js";
import {
  componentPage,
  type Facts,
  guidelinesPage,
  MD_HEADER,
  tokensPage,
} from "./reference.js";
import { code, fence } from "./text.js";
import type { Model } from "./model.js";

/** Where the skills are written, relative to ROOT. The whole directory is generated. */
export const SKILLS_DIR = "packages/ui-atoms/skills";
export const SKILL_NAME = "ui-atoms";

/** A YAML double-quoted scalar. */
const yaml = (s: string) => JSON.stringify(s);

export const SKILL_DESCRIPTION = `Use when building or changing UI with ${PACKAGE_NAME}: choosing a component, its parts, props, variants or sizes, composing parts with the render prop, picking a colour or radius token, or setting up the neutral, tilli, nudge or beacon themes, dark mode or high contrast.`;

function skillPage(model: Model): string {
  const out: string[] = [
    "---",
    `name: ${SKILL_NAME}`,
    `description: ${yaml(SKILL_DESCRIPTION)}`,
    "metadata:",
    "  type: core",
    `  library: ${yaml(PACKAGE_NAME)}`,
    `  library_version: ${yaml(model.version)}`,
    "---",
    "",
    MD_HEADER.trim(),
    "",
    "# ui-atoms",
    "",
    `The reference for ${code(PACKAGE_NAME)} ${model.version}: React 19 + Tailwind CSS v4 components on Base UI, following the coss ui conventions. It is generated from the package's source and ships inside the package, so it describes the version this project has installed. Prefer it over anything remembered about ui-atoms, coss ui or shadcn/ui.`,
    "",
    `If the installed version (${code(`node_modules/${PACKAGE_NAME}/package.json`)}) is not ${model.version}, this is a stale copy: read ${code(`node_modules/${PACKAGE_NAME}/skills/${SKILL_NAME}/`)} instead.`,
    "",
    "## Rules",
    "",
    "1. Before using a component, read its page in [references/components/](references/components/). Use only the parts, props, variants and sizes the page lists: one that is not listed does not exist.",
    `2. Import each component from its own entry, as its page shows (${code(`${PACKAGE_NAME}/button`)}). The package has no root entry.`,
    "3. Every part has three exports: `DialogPopup` (styled), `DialogPopupPrimitive` (behaviour and `data-slot`, unstyled) and `dialogPopupVariants` (the cva variants object). Use the styled part unless the task is to restyle it.",
    "4. Parts are composed with Base UI's `render` prop. There is no `asChild`.",
    "5. Colours and the radius are tokens: CSS custom properties with Tailwind classes (`bg-background`, `text-muted-foreground`, `border-border`). Their names and values per theme are in [references/tokens.md](references/tokens.md).",
    `6. Keep the theme the project already imports. Without one to follow, tilli is the brand theme (${code(`${THEMES_PACKAGE_NAME}/tilli.css`)}) and neutral is the sheet in this package; use nudge or beacon only when asked.`,
    "7. A component with an optional peer in the table below fails with a module-not-found error naming that peer until it is installed.",
    "",
    "## Setup",
    "",
    "For a project that has the package but not its styles. The Tailwind entry css needs the sheet and the package's class strings in scan scope:",
    "",
    fence(
      "css",
      `@import "tailwindcss";\n@import "${PACKAGE_NAME}/styles.css";\n@source "../node_modules/${PACKAGE_NAME}/dist";`,
    ),
    "",
    `For tilli, nudge or beacon, install ${code(THEMES_PACKAGE_NAME)} and import ${code(`${THEMES_PACKAGE_NAME}/<theme>.css`)} instead of ${code("styles.css")}. ${code('data-theme="dark"')} on ${code("<html>")} switches to dark, ${code('data-theme="system"')} follows the OS, and ${code("data-contrast")} does the same for high contrast. The toggle runtime (${code("ThemeScript")}, ${code("useTheme")}) is ${code(`${PACKAGE_NAME}/theme`)}. Fonts are variables the project sets: ${code("--font-header")}, ${code("--font-body")}, ${code("--font-mono")}, optional ${code("--font-button")}. The details are in [references/guidelines.md](references/guidelines.md).`,
    "",
    "## Components",
    "",
    "| Component | Import | Parts | Optional peer |",
    "|---|---|---|---|",
  ];
  for (const c of model.components)
    out.push(
      `| [${c.name}](references/components/${c.dir}.md) | ${code(c.subpath)} | ${c.parts.length} | ${c.optionalPeer ? code(c.optionalPeer) : ""} |`,
    );
  out.push(
    "",
    "## References",
    "",
    "- [references/guidelines.md](references/guidelines.md): installation, styling, theming, high contrast and accessibility, as the repository documents them",
    "- [references/tokens.md](references/tokens.md): every token per theme, mode and contrast setting, with measured text contrast",
    "- [references/components/](references/components/): one page per component, with its parts, props, variants, `data-slot` values and the Storybook stories as code",
    "",
  );
  return out.join("\n");
}

/** Every file under SKILLS_DIR, keyed by its path there. */
export function skillFiles(model: Model, facts: Facts): Map<string, string> {
  const out = new Map<string, string>();
  const at = (path: string) => `${SKILL_NAME}/${path}`;
  out.set(at("SKILL.md"), skillPage(model));
  out.set(at("references/guidelines.md"), guidelinesPage(model));
  out.set(at("references/tokens.md"), tokensPage(model, facts, "package"));
  for (const c of model.components)
    out.set(
      at(`references/components/${c.dir}.md`),
      componentPage(c, facts, "package"),
    );
  return new Map([...out].sort(([a], [b]) => a.localeCompare(b)));
}
