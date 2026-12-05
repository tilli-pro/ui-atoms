# Empty

`Empty` is the `@tilli.dev/ui-atoms/empty` entry: 6 styled parts.

## What you supply

- The parts, composed as in the example below: `Empty`, `EmptyContent`, `EmptyDescription`, `EmptyHeader`, `EmptyMedia`, `EmptyTitle`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/empty`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`EmptyMedia` (on top of `React.ComponentProps<"div">`):

- `variant?: VariantProps<typeof emptyMediaVariants>["variant"]`

## Variants

- `emptyMediaVariants` `variant`: default (default), icon

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-empty--default)):

```tsx
<Empty>
  <EmptyHeader>
    <EmptyMedia variant="icon">📭</EmptyMedia>
    <EmptyTitle>No results</EmptyTitle>
    <EmptyDescription>
      No items match your search criteria.
    </EmptyDescription>
  </EmptyHeader>
  <EmptyContent>
    <p>Try adjusting your filters.</p>
  </EmptyContent>
</Empty>
```

The full reference (every story, class set and static markup) is design-system/components/empty.md in the repository.
