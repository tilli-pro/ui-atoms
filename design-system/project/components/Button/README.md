# Button

`Button` is the `@tilli.dev/ui-atoms/button` entry: 1 styled part.

## What you supply

- The parts, composed as in the example below: `Button`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/button`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`Button` (on top of `useRender.ComponentProps<"button">`):

- `variant?: VariantProps<typeof buttonVariants>["variant"]`
- `size?: VariantProps<typeof buttonVariants>["size"]`
- `loading?: boolean` — BTN-2, from the base: renders the loading indicator, sets `data-loading` and `aria-disabled`, and disables the control.

## Variants

- `buttonVariants` `size`: default (default), icon, icon-lg, icon-sm, icon-xl, icon-xs, lg, sm, xl, xs
- `buttonVariants` `variant`: brand, default (default), destructive, destructive-outline, ghost, link, outline, secondary

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-button--default)):

```tsx
<Button variant="default" size="default" disabled={false}>Button</Button>
```

The full reference (every story, class set and static markup) is design-system/components/button.md in the repository.
