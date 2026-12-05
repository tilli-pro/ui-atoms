# Sheet

`Sheet` is the `@tilli.dev/ui-atoms/sheet` entry: 12 styled parts built on Base UI's `dialog`.

## What you supply

- The parts, composed as in the example below: `Sheet`, `SheetBackdrop`, `SheetClose`, `SheetDescription`, `SheetFooter`, `SheetHeader`, `SheetPanel`, `SheetPopup`, `SheetPortal`, `SheetTitle`, `SheetTrigger`, `SheetViewport`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/sheet`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`SheetFooter` (on top of `useRender.ComponentProps<"div">`):

- `variant?: "bare" | "default"`

`SheetPanel` (on top of `useRender.ComponentProps<"div">`):

- `scrollFade?: boolean`

`SheetPopup` (on top of `BaseUISheet.Popup.Props`):

- `showCloseButton?: boolean` — Renders the top-end close control (base default `true`).
- `side?: SheetSide`
- `variant?: SheetVariant`
- `closeProps?: BaseUISheet.Close.Props`
- `portalProps?: BaseUISheet.Portal.Props`

`SheetViewport` (on top of `BaseUISheet.Viewport.Props`):

- `side?: SheetSide`
- `variant?: SheetVariant`

## Variants

- `sheetFooterVariants` `variant`: bare, default (default)
- `sheetPopupVariants` `side`: bottom, left, right (default), top
- `sheetPopupVariants` `variant`: default (default), inset
- `sheetViewportVariants` `side`: bottom, left, right, top
- `sheetViewportVariants` `variant`: default (default), inset

## Example

The `Right` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-sheet--right)):

```tsx
<Sheet>
  <SheetTrigger render={<Button variant="outline" />}>
    Open Sheet
  </SheetTrigger>
  <SheetContent side="right">
    <SheetHeader>
      <SheetTitle>Sheet Title</SheetTitle>
      <SheetDescription>Sheet description.</SheetDescription>
    </SheetHeader>
    <SheetPanel>
      <p>
        Body content goes in `SheetPanel`: it is padded to line up with the
        header and scrolls when it is taller than the sheet.
      </p>
    </SheetPanel>
  </SheetContent>
</Sheet>
```

The full reference (every story, class set and static markup) is design-system/components/sheet.md in the repository.
