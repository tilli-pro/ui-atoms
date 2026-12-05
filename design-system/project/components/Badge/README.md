# Badge

`Badge` is the `@tilli.dev/ui-atoms/badge` entry: 1 styled part.

## What you supply

- The parts, composed as in the example below: `Badge`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/badge`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`Badge` (on top of `useRender.ComponentProps<"span">`):

- `size?: VariantProps<typeof badgeVariants>["size"]`
- `variant?: VariantProps<typeof badgeVariants>["variant"]`

## Variants

- `badgeVariants` `size`: default (default), lg, sm
- `badgeVariants` `variant`: default (default), destructive, error, info, outline, secondary, success, warning

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-badge--default)):

```tsx
<Badge variant="default" size="default">Badge</Badge>
```

The full reference (every story, class set and static markup) is design-system/components/badge.md in the repository.
