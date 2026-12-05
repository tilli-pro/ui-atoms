/** Colour maths and the artifact format's colour-value grammar. */

export interface Oklch {
  l: number;
  c: number;
  h: number;
  alpha?: number;
}

const OKLCH =
  /^oklch\(\s*(-?\d*\.?\d+%?)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)(?:\s*\/\s*(\d*\.?\d+%?))?\s*\)$/i;

export function parseOklch(value: string): Oklch | undefined {
  const m = OKLCH.exec(value.trim());
  if (!m) return;
  const [, l = "", c = "", h = "", a] = m;
  const L = l.endsWith("%") ? Number(l.slice(0, -1)) / 100 : Number(l);
  const alpha =
    a === undefined
      ? undefined
      : a.endsWith("%")
        ? Number(a.slice(0, -1)) / 100
        : Number(a);
  return alpha === undefined
    ? { l: L, c: Number(c), h: Number(h) }
    : { l: L, c: Number(c), h: Number(h), alpha };
}

function toLinearSrgb({ l, c, h }: Oklch): [number, number, number] {
  const hue = (h * Math.PI) / 180;
  const a = c * Math.cos(hue);
  const b = c * Math.sin(hue);
  const lp = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mp = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const sp = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * lp - 3.3077115913 * mp + 0.2309699292 * sp,
    -1.2684380046 * lp + 2.6097574011 * mp - 0.3413193965 * sp,
    -0.0041960863 * lp - 0.7034186147 * mp + 1.707614701 * sp,
  ];
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const encode = (x: number) =>
  x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;

/** The sRGB hex of an oklch colour (clamped; every token in this repo is inside sRGB). */
export function toHex(color: Oklch): string {
  return `#${toLinearSrgb(color)
    .map((x) =>
      Math.round(encode(clamp(x)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function luminance(color: Oklch): number {
  const [r = 0, g = 0, b = 0] = toLinearSrgb(color).map(clamp);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio of two opaque colours. */
export function contrast(a: Oklch, b: Oklch): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Why a value cannot go into the artifact's `tokens.json` as a colour, or undefined. */
export function colorValueProblem(value: string): string | undefined {
  const v = value.trim();
  if (/var\(/i.test(v)) return "references another custom property (var())";
  if (/color-mix\(/i.test(v)) return "is computed (color-mix())";
  if (/calc\(/i.test(v)) return "is computed (calc())";
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return;
  if (/^(rgba?|hsla?|oklch|oklab|lab|lch|color)\([^()]*\)$/i.test(v)) return;
  if (/^\{[A-Za-z0-9][A-Za-z0-9_.-]{0,63}\}$/.test(v)) return;
  if (/^[a-z]+$/i.test(v)) return "is a named colour";
  return "is not a colour literal";
}
