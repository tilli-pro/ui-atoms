# @tilli.dev/ui-atoms

## 1.4.2

### Patch Changes

- 582ebe5: **`toast`: an updated toast now replays coss's animation.** Adding a toast with an `id` that is already on screen, or calling `toastManager.update`, used to flash a green (or red, for `type: "error"`) outline around it for half a second. That outline was our own stand-in. It is replaced with the keyframes coss ships: a short scale pulse (0.32s), and a horizontal shake for errors (0.28s). An error keeps its red outline as well, alongside the shake; the green one is gone. Nothing changes in the component's API, and `prefers-reduced-motion` still turns the animation off.

## 1.4.1

### Patch Changes

- b7cf3e9: The skill's reference pages now state in code blocks what was only in tables: each component page opens with its import line, its unstyled parts and every variants object's options and defaults, and the tokens page lists each theme's token sets as CSS. Tools that index code blocks and drop tables (Context7) now carry the token values and the part structure.

## 1.4.0

### Minor Changes

- 6b9b6b9: The package now ships its reference as an agent skill in `skills/ui-atoms/`: a `SKILL.md` with the rules and the component index, one page per component (parts, props, variants, `data-slot` values and the stories as code), the tokens and the guidelines. It is generated from the source and stamped with the released version, so a coding agent in a project that installs the package can read the API of that exact version from disk. Run `npx @tanstack/intent@latest install`, or copy `node_modules/@tilli.dev/ui-atoms/skills/ui-atoms` into your agent's skills folder. It adds about 110 KB to the download and 0.5 MB on disk; nothing in `dist` changes.

## 1.3.0

### Minor Changes

- 97250b2: **`./segmented-control` (breaking for its users):** it is now coss's segmented control. The component published since 1.0.0
  under that name was our own data-driven radiogroup (`options` / `value` / `onChange`) and
  had nothing to do with the coss item; it is removed, with no alias.
  
  The new component is a styling shell with a sliding indicator and no state of its own. The
  element passed to `render` supplies the semantics and the state, so choose it from the
  interaction: radio group primitives for one required value, toggle group primitives for a
  filter that can be cleared, `<nav>` and links for navigation. Behaviour props go on the
  rendered element, not on `SegmentedControl` or `SegmentedControlItem`.
  
  ```tsx
  // before
  <SegmentedControl
    ariaLabelledBy="period-label"
    onChange={setPeriod}
    options={[
      { label: "Day", value: "day" },
      { label: "Week", value: "week" },
    ]}
    value={period}
  />
  
  // after
  import { Radio } from "@base-ui/react/radio";
  import { RadioGroupPrimitive } from "@tilli.dev/ui-atoms/radio-group";
  
  <SegmentedControl
    aria-labelledby="period-label"
    render={<RadioGroupPrimitive onValueChange={setPeriod} value={period} />}
  >
    <SegmentedControlItem render={<Radio.Root value="day" />}>Day</SegmentedControlItem>
    <SegmentedControlItem render={<Radio.Root value="week" />}>Week</SegmentedControlItem>
  </SegmentedControl>
  ```
  
  Use Base UI's `Radio.Root` for the items rather than our `RadioPrimitive`, which always
  renders its own indicator in place of children.
  
  - Exports: `SegmentedControl`, `SegmentedControlItem`, their `*Primitive` forms,
    `segmentedControlVariants`, `segmentedControlItemVariants`,
    `segmentedControlIndicatorVariants`, and the strings shared with `tabs`
    (`SegmentedControlSize`, `segmentedControlItemSizeClassNames`,
    `segmentedControlItemLayoutClassName`, `segmentedControlIndicatorSurfaceClassName`).
    `SegmentedControlOption` is gone, and `SegmentedControlProps` now describes the new root.
  - `size="sm" | "default" | "lg"` on the control is inherited by every item.
  - Looks: a muted track with a raised pill that slides to the active item, instead of a
    bordered row with a `primary` fill. The control is `w-fit` rather than full width; add
    `className="w-full"` to it and `className="grow"` to the items for the old layout.
  - `disabled` is no longer a prop of the control; disable the rendered group or item.
  
  `tabs` is unchanged: it takes the same four strings from the component file, as upstream,
  and the internal `src/lib/segmented-control.ts` that held them is removed.

### Patch Changes

- bb5c804: **Titles now use the header font.** The title parts of `card`, `dialog`, `alert-dialog`, `sheet`, `drawer` and `empty` carry the class `font-heading`, but the theme only defined `font-header`, so the class produced no CSS and a title was set in `--font-header` only when it happened to render as an `h1`–`h3`. `font-heading` is now an alias of `font-header`. `CardTitle` and `EmptyTitle` change from the body font to the header font where the two differ.

## 1.2.1

### Patch Changes

- 4d15cba: The coss base moves from `b2336c4` (2026-11-17) to `11f4620` (2026-11-24), and the five
  upstream changes in between are ported:
  
  - `composer`: a trigger query accepts `+`, so `:+1` suggests 👍. After a trailing space the
    suggestion list stays open only while an item's label continues past what was typed,
    instead of lingering on any match. The query is re-read when the input regains focus,
    and a blur no longer marks the query as dismissed.
  - `composer`: the suggestion popup no longer flips to the fallback axis and is capped to
    the available height; the list scrolls inside it at up to 16rem.
  - `chat`: the reaction picker's trigger shows `SmilePlusIcon` instead of `HeartIcon`.
  
  No props, exports or dependencies change.

## 1.2.0

### Minor Changes

- b6b71e7: Extended theming: an opt-in runtime, a theming selector of your choosing, high contrast, and
  themes derived from two colours.
  
  New `./theme`:
  
  - `useTheme()` returns `theme` (the choice: `light | dark | system`), `resolvedTheme`
    (`light | dark`), `contrast`, `resolvedContrast`, `setTheme` and `setContrast`. It needs no
    provider, persists to `localStorage`, syncs across tabs and follows the OS for `system`.
  - `ThemeScript` (and `getThemeScript()` for non-React shells) applies the stored theme before
    first paint. It is generated from the same config as the hook and takes a `nonce`.
  - `ThemeProvider` is optional: it supplies a non-default config (`defineThemeConfig`) or themes
    an element other than `<html>`. `attribute` may be any `data-*` name or `"class"`, and the
    value written for each state is configurable.
  - `createThemeStore` / `defaultThemeStore` for use outside React.
  - `useCustomTheme(tokens)` and `applyThemeTokens(tokens, element)` override tokens at runtime
    and restore exactly what was there; `THEME_TOKENS` and `tokenToCssVariable` describe the set.
  - `applyThemeSeeds({ primary, background }, element)` sets the seeds of a seeded theme.
  
  New `./styles/core.css`: everything in `styles.css` with no selector attached. The token sets
  are Tailwind utilities (`theme-neutral-light`, `theme-neutral-dark` for the default theme), so a consumer who themes with
  their own selector imports the core and writes:
  
  ```css
  @custom-variant dark (&:where(.dark, .dark *));
  :root { @apply theme-neutral-light theme-mode-light; }
  .dark { @apply theme-neutral-dark theme-mode-dark; }
  ```
  
  Each utility is also usable as a class to theme a subtree.
  
  New `data-theme` values: `system` follows the OS in CSS alone; `system-light` and `system-dark`
  are what the runtime writes while following it. `dark:` matches `system` when the OS is dark.
  
  High contrast: `data-contrast` (`normal`, `high`, `system`, `system-normal`, `system-high`), a
  `high-contrast:` variant, and the `theme-neutral-contrast-light` / `theme-neutral-contrast-dark`
  utilities. High contrast gives muted text the foreground colour and gives borders and inputs
  the muted-text colour.
  
  Seeded themes: `theme-seeded` derives every colour token from `--seed-primary` and
  `--seed-background` with `color-mix()`; status and chart colours keep the default theme's
  values. `theme-mode-light` and `theme-mode-dark` set `color-scheme` and the `--theme-light` /
  `--theme-dark` toggles, which let any CSS pick a value per mode:
  `var(--theme-light, 97%) var(--theme-dark, 90%)`.
  
  Brand colour: three new tokens in the default theme, `--brand`, `--brand-foreground` and
  `--brand-illustration` (classes `bg-brand`, `text-brand-foreground`, …), and a `brand` variant on
  `Button`. `--primary` stays neutral. `THEME_TOKENS` gains `brand`, `brandForeground` and
  `brandIllustration`.
  
  Colour values are now held to one standard: `oklch(L C H)` with at most four decimals of
  lightness and chroma and two of hue, and inside sRGB so each has an exact hex. **This changes
  some default values for existing consumers of `styles.css`:**
  
  - The status colours (`--destructive`, `--success`, `--warning`, `--info` and their
    `-foreground` pairs), the five chart colours and the dark `--sidebar-primary` were outside
    sRGB or carried a third hue decimal. Each keeps its lightness and hue; chroma is lowered to
    the most sRGB can show. The visible shift is small (for example destructive `#E7000B` →
    `#E30117`).
  - The dark theme now sets `--background-secondary` (to the dark `--muted` value). It never did,
    so it kept the light value in dark mode.
  - Greys, `--primary`, borders and every other token are unchanged.
  
  The light and dark rules also gain the two toggle properties and `color-scheme`, so in the dark
  theme native scrollbars and unstyled native form controls now render dark.
  
  `--radius` is now declared on `:root` only. In 1.1.0 it was also re-declared on
  `[data-theme="light"]` and `[data-theme="system-light"]`, so a light scope reset a `--radius`
  overridden on an ancestor back to the default. It now inherits the ancestor's value like any
  other custom property. If you relied on the reset, set `--radius` on the light scope yourself.

## 1.1.0

### Minor Changes

- 36c5487: The coss base moves from `8163481` (2026-09-16) to `b2336c4` (2026-11-17), and every upstream
  change since is ported.
  
  New in `./avatar`: `AvatarGroup` (overlapping avatars, each cut out around its neighbour;
  `topmost="first" | "last"`) and `AvatarGroupCount`, with `AvatarGroupPrimitive`,
  `avatarGroupVariants` and `avatarGroupCountVariants`. An avatar's size is now the
  `--avatar-size` custom property (default `--spacing(8)`, as before), which also scales the
  fallback text; `--avatar-gap`, `--avatar-overlap` and `--avatar-nudge` tune a group.
  
  Visible changes:
  
  - `DialogTitle`, `AlertDialogTitle`, `DrawerTitle` and `EmptyTitle` are `font-bold` (were
    `font-semibold`).
  - `AvatarFallback` is `bg-border` (was `bg-muted`), and `Avatar` no longer paints
    `bg-background` behind a transparent image.
  - A bottom `Drawer` pads its top by the safe-area inset instead of a fixed `pt-12`, and moves
    above the on-screen keyboard (`Drawer.VirtualKeyboardProvider`).
  - `Textarea`'s wrapper is `inline-grid` (was `inline-flex`).
  - The calendar's month dropdown is formatted by the active date library, so it follows the
    `locale` prop instead of the browser's.
  
  Fixes taken from upstream:
  
  - Reduced motion: dialogs fade without scaling or sliding, toasts fade in place and skip the
    result animation, and the tabs indicator does not slide.
  - RTL: the switch thumb, and the switch-style checkbox items in `menu`, `context-menu` and
    the drawer menu, travel the right way.
  - iOS Safari: dialog, alert-dialog and command backdrops cover the page behind the dynamic
    toolbar; the composer's submit button no longer steals focus from the input, and an empty
    composer inside a drawer no longer pans the page on focus.
  
  Kept ahead of the base: `ComboboxChipRemove` still defaults `aria-label="Remove"` (the base
  dropped it; Base UI 1.8.0 gives the icon-only button no name of its own).
  
  Provenance: `carousel` and `resizable` are recorded as derived from shadcn/ui (pinned under
  `.shadcn-base/`), which they always were; THIRD-PARTY-NOTICES is corrected to say so.
  
  `sheet` is re-based on coss's sheet (it was the last v2 implementation of a dialog-like
  surface). New: `SheetPanel`, the padded, scrolling body — the old sheet had no body part, so
  content placed after `SheetHeader` ran edge to edge; `SheetViewport`; `variant="inset"` on
  `SheetPopup` (a rounded, floating sheet from `sm:` up); `variant="bare"` on `SheetFooter`;
  `closeProps` and `portalProps` on `SheetPopup`; and the `*Primitive` parts and cva variants
  (`sheetPopupVariants`, …). Every existing export name is kept, including the `SheetContent`
  and `SheetOverlay` aliases. Visible changes: a right or left sheet is `max-w-md` (was
  `max-w-sm`) with a border on its inner edge, the header is `p-6` with a `text-xl` bold title,
  the footer is a right-aligned row on a muted band, the close control is a ghost icon button,
  and the sheet fades and slides 2rem in instead of sliding its full width. Wrap body content
  in `SheetPanel` when migrating.
  
  **Breaking for `./resizable` users:** the optional peer `react-resizable-panels` moves from
  `^3` to `^4`, and the component is re-ported onto shadcn/ui's 4.x resizable. The three
  exports are unchanged, but their props are 4.x's: `direction` is now `orientation`; a
  numeric size is pixels and a percentage is a string (`defaultSize={50}` becomes
  `defaultSize="50%"`); `autoSaveId` is replaced by the library's `useDefaultLayout`; and
  `onLayout` is `onLayoutChange`. Selectors keyed on `data-panel-group-direction` must move
  to `aria-orientation`.
  
  `./resizable` also follows the package conventions now: `ResizableHandleGrip` is its own
  part (pass children to swap the icon), the `*Primitive` parts and the cva variants
  (`resizableHandleVariants`, `resizableHandleGripVariants`, `resizablePanelGroupVariants`)
  are exported, focus is the same halo the inputs use, the line takes the ring colour
  on hover and while dragging, and a disabled handle fades.
  
  The optional `motion` peer now also accepts 13 and 14 (`./chat`, `./number-ticker` and
  `./spinning-text` are tested on 14). Development moves to `@base-ui/react` 1.9.0; the peer
  range (`>=1.8.0 <2`) is unchanged.
  
  Accessibility: a calendar day button's accessible name now contains the number it shows
  (WCAG 2.5.3). In English that means "Sunday, November 1, 2026" where it was "Sunday,
  November 1st, 2026"; locales whose long date already uses the plain number are unchanged,
  and a `labels.labelDayButton` you pass still takes precedence. Tests that look a day up by
  its full name need the ordinal removed.
- 8de46f5: `sidebar` is re-based on coss's own Base UI sidebar (`.coss-base/sidebar.tsx` at the pinned
  revision). Our divergences stay (SBR-1..7): exported width constants with the 14rem default,
  the 7-year state cookie, the zero-delay `TooltipProvider`, the OS-aware rail title,
  `type="button"` on `SidebarMenuButton`, `SidebarTriggerMobile`, and a `document.cookie`
  fallback where the Cookie Store API is missing. New from the base: `SidebarContent` scrolls
  inside `ScrollArea` with a fade, icon sizing yields to a `size-*` class on the icon, logical
  (RTL-safe) spacing, `SidebarContext` and `sidebarMenuButtonVariants` are exported.
  
  New `./composer`: coss's composer (input with `@`-style trigger tokens, popup list, status,
  actions, submit) with its editor libs under `src/lib/composer-*.ts` and the
  `useComposerEditor` hook.
  
  `./hooks` now exports `useMediaQuery` (coss's breakpoint-aware hook, also the new
  implementation behind `useIsMobile`) and `useCopyToClipboard`.
  
  New `./chat`: coss's chat kit (post-pin, taken wholesale with imports rewritten) — a
  composite rather than an atom. `ChatConversation` with the `useChatScroll` controller,
  `ChatMessage` and its layout parts (`ChatMessageLayout`, `ChatMessageAvatar`,
  `ChatMessageHeader`, `ChatMessageContent`, `ChatMessageFooter`), bubbles, `ChatMessageText`
  with mentions, collapsible long messages, delivery and typing indicators, reaction chips and
  picker, the message action toolbar, reply preview and reply reference, member lists and
  message info, date pill, unread divider, and empty/loading/status states. Its animations
  use `motion`, which stays an optional peer: install it to import `./chat`.

### Patch Changes

- 746429a: `dark:` utilities now apply inside a dark theme. The variant in `styles.css` was defined as
  `&:is([data-theme="dark"])`, which matches only the element that carries the attribute, so
  with `data-theme="dark"` on `<html>` none of the `dark:` classes in any component took
  effect; dark mode looked mostly right only because the colour tokens swap through CSS
  variables. It is now `&:where([data-theme="dark"], [data-theme="dark"] *)`.
  
  Visible in dark mode: inputs, textareas, selects and similar fields get their translucent
  `input` background, popups and cards get their top highlight instead of the light theme's
  bottom shadow, the tabs indicator and segmented surfaces use `input`, and focus rings and
  invalid states use their dark values. Light mode is unchanged. If you worked around this by
  restating `dark:` styles under your own selector, those overrides can go.
  
  `data-theme="system-dark"` is accepted as a second dark value, for both the `dark:` variant
  and the dark tokens. It is what a theme script writes when the user has made no choice and
  the OS is dark, so a page can tell a followed preference from an explicit one.
- 1f1a26d: `menu`, `context-menu`, `select`, `autocomplete` and `combobox` popups animate open and closed
  again. Base UI sets `data-starting-style` / `data-ending-style` on the Popup element; coss's older
  shape reacted to them from a wrapper `<span>` with `has-data-starting-style:` rules, and when the
  base moved the classes onto the Popup (MNU-2) it dropped the transition instead of rewriting it,
  while its popover kept one. Autocomplete and combobox still have the frame `<span>`, but the base
  kept only `transition-[scale,opacity]` on it with no starting or ending rules.
  
  Menu, context-menu and select now carry `transition-[scale,opacity]` with `data-starting-style:`
  and `data-ending-style:` scale/opacity rules on the element Base UI marks (MNU-7, CTX-2, SEL-3);
  autocomplete and combobox carry the same as `has-data-starting-style:` / `has-data-ending-style:`
  rules on their frame span (ACP-2, CBX-8). All five fade and scale in, and stay mounted through the
  exit transition instead of unmounting at once.

## 1.0.0

### Major Changes

- First public release. React 19 + Tailwind CSS v4 components on `@base-ui/react`, derived from the coss ui registry: flat per-part exports, styled + `*Primitive` + cva variants for every part, `render`-prop composition, `data-slot` selectors, an unbundled ESM build that preserves `"use client"` directives, and the canonical `styles.css` theme in light and dark. Documentation: https://tilli-pro.github.io/ui-atoms/
