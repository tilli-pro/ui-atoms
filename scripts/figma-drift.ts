/**
 * Compares the Figma design system ("ui-atoms — Beacon design system") with this repository.
 *
 * Figma's Variables REST API needs an Enterprise plan, so the check works offline against
 * `packages/ui-atoms/figma/snapshot.json`: an export of the file's colour and radius variables
 * and its component variant options, refreshed whenever the Figma file is synced to a release.
 *
 * It reports:
 *  - tokens: every beacon-theme colour in design-system/tokens.json, in Light, Dark and both
 *    high-contrast modes, against the Figma variable of the same name (±1 per sRGB channel);
 *  - radius: the radius steps against the Radius variables;
 *  - coverage: components with a design-system page but no Figma page;
 *  - variants: cva options in the component pages that a Figma variant property lacks, or has extra.
 *
 * Token and coverage problems fail the run. Variant gaps are warnings unless --strict is passed.
 *
 * Usage: node scripts/figma-drift.ts [--strict] [--json]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseOklch, toHex } from "./design-system/color.js";

const ROOT = join(import.meta.dirname, "..");
const strict = process.argv.includes("--strict");
const asJson = process.argv.includes("--json");

type Modes = Record<string, string>;
interface Snapshot {
  figmaVersion: string;
  variables: {
    Color: Record<string, Modes>;
    Radius: Record<string, { Value: number }>;
  };
  components: Record<string, { page: string; props: Record<string, string[]> }>;
  pages: string[];
}
interface Tokens {
  themes: Record<string, Record<string, Record<string, string>>>;
  radius: { radius: string; steps: Record<string, { px: string }> };
}

const snap = JSON.parse(
  readFileSync(join(ROOT, "packages/ui-atoms/figma/snapshot.json"), "utf8"),
) as Snapshot;
const tokens = JSON.parse(
  readFileSync(join(ROOT, "design-system/tokens.json"), "utf8"),
) as Tokens;

const errors: string[] = [];
const warnings: string[] = [];

// ---------- tokens ----------
const beacon = tokens.themes.beacon;
if (!beacon) throw new Error("tokens.json has no beacon theme");
const modes: Record<string, Record<string, string>> = {
  Light: { ...beacon.light },
  Dark: { ...beacon.dark },
  "Light HC": { ...beacon.light, ...beacon["light-high-contrast"] },
  "Dark HC": { ...beacon.dark, ...beacon["dark-high-contrast"] },
};
const hexOf = (value: string): string | undefined => {
  const c = parseOklch(value);
  if (!c) return;
  const alpha =
    c.alpha === undefined || c.alpha >= 1
      ? ""
      : Math.round(c.alpha * 255)
          .toString(16)
          .padStart(2, "0");
  return toHex(c) + alpha;
};
const channels = (hex: string) =>
  (hex.slice(1).match(/../g) ?? []).map((x) => Number.parseInt(x, 16));
const close = (a: string, b: string) => {
  const x = channels(a);
  const y = channels(b);
  if (x.length !== y.length) return false;
  return x.every((v, i) => Math.abs(v - (y[i] ?? -99)) <= 1);
};

const figmaByToken = new Map<string, [string, Modes]>();
for (const [name, value] of Object.entries(snap.variables.Color)) {
  figmaByToken.set(name.split("/").pop() ?? name, [name, value]);
}
const codeTokens = new Set<string>();
for (const [mode, values] of Object.entries(modes)) {
  for (const [token, value] of Object.entries(values)) {
    const hex = hexOf(value);
    if (!hex) continue;
    codeTokens.add(token);
    const figma = figmaByToken.get(token);
    if (!figma) {
      if (mode === "Light") errors.push(`token ${token}: no Figma variable`);
      continue;
    }
    const [figmaName, figmaModes] = figma;
    const got = figmaModes[mode];
    if (!got)
      errors.push(`token ${token}: Figma ${figmaName} has no ${mode} value`);
    else if (!close(hex, got))
      errors.push(
        `token ${token} (${mode}): code ${hex}, Figma ${figmaName} ${got}`,
      );
  }
}
for (const [token, [figmaName]] of figmaByToken) {
  if (!codeTokens.has(token))
    warnings.push(`Figma variable ${figmaName} has no token in tokens.json`);
}

// ---------- radius ----------
const radiusPx = (v: string) =>
  v.endsWith("rem") ? Number.parseFloat(v) * 16 : Number.parseFloat(v);
const radiusWant: Record<string, number> = {
  "radius/radius": radiusPx(tokens.radius.radius),
};
for (const [step, { px }] of Object.entries(tokens.radius.steps)) {
  radiusWant[`radius/${step.replace(/^radius-/, "")}`] = radiusPx(px);
}
for (const [name, want] of Object.entries(radiusWant)) {
  const got = snap.variables.Radius[name]?.Value;
  if (got === undefined) errors.push(`radius ${name}: no Figma variable`);
  else if (got !== want)
    errors.push(`radius ${name}: code ${want}px, Figma ${got}px`);
}

// ---------- coverage ----------
const PAGE_OF: Record<string, string> = {
  "segmented-control": "Tabs",
  meter: "Progress",
  "toggle-group": "Toggle",
  sheet: "Sheet & Drawer",
  drawer: "Sheet & Drawer",
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const pages = new Set(snap.pages.map(norm));
const docDir = join(ROOT, "design-system/components");
const docs = readdirSync(docDir).filter((f) => f.endsWith(".md"));
for (const file of docs) {
  const slug = file.replace(/\.md$/, "");
  const page = PAGE_OF[slug] ?? slug;
  if (!pages.has(norm(page)))
    errors.push(`component ${slug}: no page in the Figma file`);
}

// ---------- variants ----------
const DOC_OF: Record<string, string> = {
  Segment: "segmented-control",
  "Composer Token": "composer",
  "Context Menu Checkbox Item": "context-menu",
  "Chat Message": "chat",
  "Chat Delivery Indicator": "chat",
};
const codeOptions = (slug: string): Map<string, string[]> => {
  const out = new Map<string, string[]>();
  let text: string;
  try {
    text = readFileSync(join(docDir, `${slug}.md`), "utf8");
  } catch {
    return out;
  }
  const section =
    text.split("## Variants, sizes and class sets")[1]?.split(/\n## /)[0] ?? "";
  for (const m of section.matchAll(/^- `([\w-]+)`: (.+)$/gm)) {
    const [, prop = "", list = ""] = m;
    const opts = [...list.matchAll(/`([^`]+)`/g)].map((x) => x[1] ?? "");
    out.set(prop, [...new Set([...(out.get(prop) ?? []), ...opts])]);
  }
  return out;
};
for (const [name, { props }] of Object.entries(snap.components)) {
  const slug = DOC_OF[name] ?? name.toLowerCase().replace(/ /g, "-");
  const code = codeOptions(slug);
  for (const [prop, figmaOpts] of Object.entries(props)) {
    const opts = code.get(prop.toLowerCase());
    if (!opts) continue;
    const missing = opts.filter((o) => !figmaOpts.includes(o));
    const extra = figmaOpts.filter((o) => !opts.includes(o));
    if (missing.length)
      warnings.push(`${name}.${prop}: Figma lacks ${missing.join(", ")}`);
    if (extra.length)
      errors.push(
        `${name}.${prop}: Figma has ${extra.join(", ")}, which the code does not`,
      );
  }
}

// ---------- report ----------
const failed = errors.length > 0 || (strict && warnings.length > 0);
if (asJson) {
  console.log(
    JSON.stringify(
      { figmaVersion: snap.figmaVersion, errors, warnings },
      null,
      2,
    ),
  );
} else {
  console.log(
    `Figma drift check against snapshot of Figma version ${snap.figmaVersion}`,
  );
  for (const e of errors) console.log(`  error    ${e}`);
  for (const w of warnings) console.log(`  warning  ${w}`);
  console.log(
    `${errors.length} error(s), ${warnings.length} warning(s)${failed ? "" : ": in step"}`,
  );
}
process.exit(failed ? 1 : 0);
