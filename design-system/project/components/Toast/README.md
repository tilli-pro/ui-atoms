# Toast

`Toast` is the `@tilli.dev/ui-atoms/toast` entry: 2 styled parts built on Base UI's `toast`.

## What you supply

- The parts, composed as in the example below: `AnchoredToastProvider`, `ToastProvider`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/toast`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`AnchoredToastProvider` (on top of `BaseUIToast.Provider.Props`):

- `portalProps?: React.ComponentProps<typeof BaseUIToast.Portal>`

`ToastProvider` (on top of `BaseUIToast.Provider.Props`):

- `portalProps?: React.ComponentProps<typeof BaseUIToast.Portal>`
- `position?: ToastPosition`

## Variants

- `anchoredToastContentVariants` `tooltipStyle`: false (default), true
- `anchoredToastRootVariants` `tooltipStyle`: false (default), true

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-toast--default)):

```tsx
<ToastProvider>
  <Button
    onClick={() =>
      toastManager.add({
        title: "Toast!",
        description: "This is a toast notification.",
      })
    }
  >
    Show Toast
  </Button>
</ToastProvider>
```

The full reference (every story, class set and static markup) is design-system/components/toast.md in the repository.
