# Dialog

`Dialog` is the `@tilli.dev/ui-atoms/dialog` entry: 13 styled parts built on Base UI's `dialog`.

## What you supply

- The parts, composed as in the example below: `Dialog`, `DialogBackdrop`, `DialogClose`, `DialogCreateHandle`, `DialogDescription`, `DialogFooter`, `DialogHeader`, `DialogPanel`, `DialogPopup`, `DialogPortal`, `DialogTitle`, `DialogTrigger`, `DialogViewport`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/dialog`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`DialogFooter` (on top of `useRender.ComponentProps<"div">`):

- `variant?: "bare" | "default"`

`DialogPanel` (on top of `useRender.ComponentProps<"div">`):

- `scrollFade?: boolean`

`DialogPopup` (on top of `BaseUIDialog.Popup.Props`):

- `showCloseButton?: boolean` — Renders the top-end close control (base default `true`).
- `bottomStickOnMobile?: boolean` — DLG-5: turns the popup into a bottom sheet below `sm:`.
- `closeProps?: BaseUIDialog.Close.Props` — DLG-4/DLG-5: the escape hatch that replaced `closeButtonClassName`.
- `portalProps?: BaseUIDialog.Portal.Props`

`DialogViewport` (on top of `BaseUIDialog.Viewport.Props`):

- `bottomStickOnMobile?: boolean`

## Variants

- `dialogFooterVariants` `variant`: bare, default (default)
- `dialogPopupVariants` `bottomStickOnMobile`: false, true (default)
- `dialogViewportVariants` `bottomStickOnMobile`: false (default), true

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-dialog--default)):

```tsx
<Dialog>
  <DialogTrigger render={<Button />}>Open Dialog</DialogTrigger>
  <DialogPortal>
    <DialogBackdrop />
    <DialogPopup>
      <DialogHeader>
        <DialogTitle>Dialog Title</DialogTitle>
        <DialogDescription>This is a dialog description.</DialogDescription>
      </DialogHeader>
      <p style={{ padding: "1rem 0" }}>Dialog content goes here.</p>
      <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
    </DialogPopup>
  </DialogPortal>
</Dialog>
```

The full reference (every story, class set and static markup) is design-system/components/dialog.md in the repository.
