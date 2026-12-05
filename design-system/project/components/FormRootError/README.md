# FormRootError

`FormRootError` is the `@tilli.dev/ui-atoms/form-root-error` entry: 1 styled part.

## What you supply

- The parts, composed as in the example below: `FormRootError`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/form-root-error`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`FormRootError` (on top of `Omit<React.ComponentProps<"p">, "title">`):

- `size?: VariantProps<typeof formRootErrorVariants>["size"]`
- `as?: React.ElementType`
- `message?: React.ReactNode` — Resolved, already-translated message. Nothing renders when blank.
- `title?: React.ReactNode` — Card variant heading (v2 rendered the translated "letsTryAgain").
- `variant?: "default" | "card"`
- `withIcon?: boolean` — Card variant: show the alert icon (v2 always did).
- `cardHeaderClassName?: string`

## Variants

- `formRootErrorVariants` `variant`: default (default), card
- `formRootErrorVariants` `size`: default (default), sm, md, lg

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-formrooterror--default)):

```tsx
<div style={{ width: "300px" }}>
  <FormRootError message="Something went wrong. Please try again." />
</div>
```

The full reference (every story, class set and static markup) is design-system/components/form-root-error.md in the repository.
