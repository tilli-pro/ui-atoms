/**
 * The "Mark and wordmark" section of the artifact: how the tilli lockup is built.
 *
 * Its source is the tilli color guide recipe (apps/playground/src/recipes/tilli-color-guide):
 * `mark.tsx` builds the lockup, `palette.ts` holds the inks, and `assets/` holds the drawn files.
 * The values are read from those files, and the generator fails if the recipe stops building the
 * lockup the way this section describes it.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  contrast,
  type Oklch,
  toHex,
} from "../../apps/playground/src/recipes/tilli-color-guide/color.js";
import {
  blue,
  cyan,
  neutral,
} from "../../apps/playground/src/recipes/tilli-color-guide/palette.js";
import { BRAND_ASSETS, ROOT } from "./paths.js";
import { code, fence } from "./text.js";

const RECIPE = "apps/playground/src/recipes/tilli-color-guide";
/** Tailwind's sizes behind the recipe's classes, in px at a 16px root. */
const SIZES = {
  lg: { classes: ["h-14", "text-5xl", "gap-3"], mark: 56, type: 48, gap: 12 },
  md: { classes: ["h-8", "text-2xl", "gap-2"], mark: 32, type: 24, gap: 8 },
} as const;

function need(text: string, parts: readonly string[], where: string): void {
  for (const part of parts)
    if (!text.includes(part))
      throw new Error(
        `design-system: ${where} no longer contains "${part}"; update scripts/design-system/wordmark.ts`,
      );
}

const attr = (svg: string, name: string): string => {
  const value = new RegExp(`\\b${name}="([^"]+)"`).exec(svg)?.[1];
  if (!value)
    throw new Error(`design-system: ${name} not found in the wordmark`);
  return value;
};

export function sectionWordmark(): string {
  const mark = readFileSync(join(ROOT, RECIPE, "mark.tsx"), "utf8");
  need(
    mark,
    ["font-heading", "font-semibold", "tracking-wide"],
    `${RECIPE}/mark.tsx`,
  );
  for (const size of Object.values(SIZES))
    need(mark, size.classes, `${RECIPE}/mark.tsx`);
  const guide = readFileSync(join(ROOT, RECIPE, "index.tsx"), "utf8");
  need(
    guide,
    [
      "<Lockup ink={neutral[950]}",
      "<Lockup ink={neutral[200]}",
      "left={neutral[0]}",
      "right={blue[200]}",
      "backgroundColor: toHex(blue[500])",
    ],
    `${RECIPE}/index.tsx`,
  );

  const icon = readFileSync(join(BRAND_ASSETS, "icon.svg"), "utf8");
  const paths = [...icon.matchAll(/<path\s+d="([^"]+)"/g)].map(
    (m) => m[1] as string,
  );
  if (paths.length !== 2)
    throw new Error("design-system: assets/icon.svg should hold two paths");
  const [back, front] = paths as [string, string];
  const drawn = readFileSync(join(BRAND_ASSETS, "tilli-wordmark.svg"), "utf8");
  const text = drawn.slice(drawn.indexOf("<text"));
  const fontSize = Number(attr(text, "font-size"));
  const tracking = attr(text, "letter-spacing");
  const weight = attr(text, "font-weight");
  const [, , width, height] = attr(drawn, "viewBox").split(" ").map(Number) as [
    number,
    number,
    number,
    number,
  ];

  const hex = (c: Oklch) => toHex(c).toLowerCase();
  const ratio = (a: Oklch, b: Oklch) => contrast(a, b).toFixed(1);
  const light = hex(neutral[950]);
  const dark = hex(neutral[200]);
  const lockup = (ink: string, size: (typeof SIZES)[keyof typeof SIZES]) =>
    `<span style="display:inline-flex;align-items:center;gap:${size.gap}px">
  <svg aria-hidden="true" fill="none" viewBox="0 0 88 99" style="height:${size.mark}px;width:auto">
    <path d="${back}" fill="${hex(cyan[400])}"/>
    <path d="${front}" fill="${hex(blue[500])}"/>
  </svg>
  <span style="font-family:var(--font-header);font-weight:${weight};font-size:${size.type}px;line-height:1;letter-spacing:${tracking};color:${ink}">tilli</span>
</span>`;

  return `# Mark and wordmark

The tilli logo is a lockup: the U mark, then the word "tilli" set in type. Prefer the files in Logos. Build it in markup only when a file will not do (it must take a theme's ink, or sit inline with text), and then build it exactly as below. Source: the tilli color guide recipe, ${code(`${RECIPE}/mark.tsx`)}.

## The wordmark

- The word is ${code("tilli")}, in lowercase.
- Face: Sora, weight ${weight} (SemiBold), through ${code("--font-header")} (the class ${code("font-heading")}).
- Letter spacing: ${code(tracking)} (Tailwind's ${code("tracking-wide")}).
- Ink on a light ground: ${code(light)} (neutral 950, the dark theme's page colour).
- Ink on a dark ground: ${code(dark)} (neutral 200, the light theme's border colour).

## The mark

- Two strokes, both always present. The back stroke is cyan ${code(hex(cyan[400]))} (${code("--brand-illustration")}), the front stroke is blue ${code(hex(blue[500]))} (${code("--brand")}). The front stroke is drawn second, so it overlaps the back one.
- Use the paths from ${code("assets/Logos/icon.svg")} unchanged, in a ${code("0 0 88 99")} viewBox. Do not redraw them.
- On the brand blue ${code(hex(blue[500]))} the mark drops its colours and stands alone, with no wordmark: front stroke white ${code(hex(neutral[0]))}, back stroke blue 200 ${code(hex(blue[200]))}.
- Blue and cyan are only ${ratio(blue[500], cyan[400])}:1 apart, so the fold reads by shape. Never use the two to tell interface states apart.

## The lockup

Mark first, wordmark to its right, centred on the same line. Two sizes:

| Size | Mark height | Wordmark size | Gap |
| --- | --- | --- | --- |
| Large (${SIZES.lg.classes.map(code).join(", ")}) | ${SIZES.lg.mark}px | ${SIZES.lg.type}px | ${SIZES.lg.gap}px |
| Medium (${SIZES.md.classes.map(code).join(", ")}) | ${SIZES.md.mark}px | ${SIZES.md.type}px | ${SIZES.md.gap}px |

The mark keeps its own proportions (${code("width: auto")}).

The large lockup on a light ground:

${fence("html", lockup(light, SIZES.lg))}

On a dark ground change only the ink, to ${code(dark)}. The medium lockup:

${fence("html", lockup(light, SIZES.md))}

In React with the package's stylesheet, the wordmark is ${code('<span className="font-heading font-semibold tracking-wide text-5xl">tilli</span>')} beside the mark at ${code("h-14 w-auto")}.

## The drawn files

${code("assets/Logos/tilli-wordmark.svg")} is the same lockup as one file, ${width} by ${height}: the mark at full height, the word at ${fontSize}px with the same weight and letter spacing, starting ${Number(attr(text, "x")) - 88}px to the right of the mark. It embeds the three Sora letters it needs, so it renders without the font installed. ${code("tilli-wordmark-dark.svg")} is the same with the dark-ground ink.
`;
}
