# AlertDialog

`AlertDialog` is the `@tilli.dev/ui-atoms/alert-dialog` entry: 12 styled parts built on Base UI's `alert-dialog`.

## What you supply

- The parts, composed as in the example below: `AlertDialog`, `AlertDialogBackdrop`, `AlertDialogClose`, `AlertDialogCreateHandle`, `AlertDialogDescription`, `AlertDialogFooter`, `AlertDialogHeader`, `AlertDialogPopup`, `AlertDialogPortal`, `AlertDialogTitle`, `AlertDialogTrigger`, `AlertDialogViewport`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/alert-dialog`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`AlertDialogFooter` (on top of `React.ComponentProps<"div">`):

- `variant?: "bare" | "default"`

`AlertDialogPopup` (on top of `BaseUIAlertDialog.Popup.Props`):

- `bottomStickOnMobile?: boolean` — Turns the popup into a bottom sheet below `sm:`.
- `portalProps?: BaseUIAlertDialog.Portal.Props`

`AlertDialogViewport` (on top of `BaseUIAlertDialog.Viewport.Props`):

- `bottomStickOnMobile?: boolean`

## Variants

- `alertDialogFooterVariants` `variant`: bare, default (default)
- `alertDialogPopupVariants` `bottomStickOnMobile`: false, true (default)
- `alertDialogViewportVariants` `bottomStickOnMobile`: false (default), true

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-alertdialog--default)):

```tsx
<AlertDialog>
  <AlertDialogTrigger render={<Button variant="destructive" />}>
    Delete
  </AlertDialogTrigger>
  <AlertDialogBackdrop />
  <AlertDialogPopup>
    <AlertDialogHeader>
      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
      <AlertDialogDescription>
        This action cannot be undone.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose render={<Button variant="outline" />}>
        Cancel
      </AlertDialogClose>
      <AlertDialogClose render={<Button variant="destructive" />}>
        Delete
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogPopup>
</AlertDialog>
```

The full reference (every story, class set and static markup) is design-system/components/alert-dialog.md in the repository.
