React 19 and Tailwind CSS v4 components on Base UI, with four themes. Default to the **tilli** theme (`tilli-light` / `tilli-dark`); neutral, nudge and beacon are the others. Every rule below is taken from the repository's own documentation and token files; where they say nothing, this book says nothing.

## Using this system

- Components are `window.UiAtoms` (67 components, every part as a named export, flat: `UiAtoms.Button`, `UiAtoms.DialogPopup`). Base UI itself is `UiAtoms.BaseUI`, for the `render` targets some components expect (a segmented control renders into `BaseUI.Radio.Root` items, for example).
- Every part comes in three flavours: the styled part (`DialogPopup`), the unstyled primitive with its `data-slot` (`DialogPopupPrimitive`), and the cva class set (`dialogPopupVariants`).
- Compose with the `render` prop, not wrappers: `<SegmentedControlItem render={<Radio.Root value="week" />}>` puts the item's look on Base UI's radio.
- Style a part by its `data-slot` (`[data-slot="button"]`), never by its generated classes.
- Themes switch by attribute: `data-theme="tilli-light"` … `data-theme="beacon-dark"` on `<html>` in this system's previews; in an app, `data-theme="light" | "dark" | "system"` with the theme's stylesheet loaded. `data-contrast="high"` raises muted text, borders and inputs.

## Visual foundations

### Colour

- `--primary` stays neutral (the brand is separate from it). It fills the default button and every neutral action.
- The brand is three tokens beside it: `--brand` (solid fills and tints, the same blue in light and dark), `--brand-foreground` (brand-coloured text and icons on a surface, lighter in dark) and `--brand-illustration` (illustration and gradients only, never behind text).
- `<Button variant="brand">` is the one component that uses the brand fill, with white text. Keep it to one per view.
- Status has its own pairs: `--destructive`, `--success`, `--warning`, `--info` fill; their `-foreground` tokens are the colour as text on `background` and `card`.
- Surfaces: `--background` (page), `--card`, `--popover`, `--muted`, `--secondary`, `--accent`, `--sidebar`. Text: `--foreground` on all of them, `--muted-foreground` for secondary text.
- The tilli palette (token file comment): one blue, `oklch(0.5502 0.2319 266.12)`, carries actions and information; greys carry a faint blue cast (hue 258) so they sit with the wordmark; cyan (`--brand-illustration`) is kept for illustration.
- Nudge: navy `--primary` (#050F3F), its blue `--brand` (#0077CC) for brand, information and the focus ring, the logo's green as `--brand-illustration` only.
- Beacon is tilli plus a spectrum (violet, pink, orange, yellow, green, cyan, slate) for telling an application's sections apart. Use `--spectrum-<hue>-contrast` on a fill, never white; the spectrum is identity, never state; blue is not in it.
- Every colour is `oklch(L C H)` inside sRGB.

### Type

- Fonts are consumer-provided CSS variables: `--font-header` (h1–h3), `--font-body` (everything else), `--font-mono` (code), optional `--font-button`. The npm package ships no font files.
- The public site sets them to "Sora" (header), "DM Sans" (body), "DM Mono" (mono), from Google Fonts; the tilli wordmark is drawn in Sora SemiBold. Set headings in Sora and everything else in DM Sans.
- This system carries those faces as files in `fonts/` (latin and latin-ext; SIL Open Font License 1.1, see `components/NOTICES.txt`), declared by `@font-face` in `tokens.css`. Load `tokens.css`, or copy the files, to get them.
- Title parts (`DialogTitle`, `CardTitle` and the like) are set in `--font-header` through the class `font-heading`; use `font-heading` (or `font-header`) for your own headings.
- Sizes are Tailwind's scale. By how many components use each: `text-sm` (43 components), `text-xs` (20 components), `text-base` (14 components), `text-lg` (5 components), `text-xl` (5 components).

### Shape, space, depth

- One base radius, `--radius: 0.625rem`; `rounded-sm` to `rounded-xl` are computed from it (radius-sm 6px, radius-md 8px, radius-lg 10px, radius-xl 14px).
- Spacing is Tailwind's 0.25rem unit. The default button is `h-8`.
- Shadows are Tailwind's, mostly at low opacity (`shadow-xs/5`).
- Focus is a 2px `--ring` ring (`focus-visible:ring-2`). Disabled is 64% opacity (`opacity-64`).
- State is styled by the data attributes the parts carry. The most used in the class strings: `data-disabled` (17 components), `data-ending-style` (17 components), `data-starting-style` (17 components), `data-orientation` (8 components), `data-checked` (7 components), `data-has-overflow-y` (6 components).

## Iconography

- Components use lucide-react icons (31 of them, e.g. ArrowDownIcon, ArrowLeft, ArrowRight, CheckCheckIcon, CheckIcon, ChevronDownIcon). Use lucide for your own icons too; an icon inside a button is sized by the button (`size-4`).
- `@tilli.dev/icons` is a scaffold with no icons yet.
- The tilli mark and wordmark are in Logos. Draw no other logo. To build the lockup in markup, follow the Mark and wordmark section: the word `tilli` in lowercase Sora SemiBold beside the two-stroke mark.

## Content

The repository documents no voice, tone or casing rules.

---

Not synced: no rules for voice and tone; high-contrast values are not separate themes (the format allows eight, and the four themes in light and dark fill them), they are in the high-contrast section and apply through `data-contrast="high"`; `theme-seeded`'s computed values (`color-mix()`, `var()`) are not tokens. Components: all built, through the package's own source (React 19, bundled).
