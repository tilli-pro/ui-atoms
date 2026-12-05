# Pagination

`Pagination` is the `@tilli.dev/ui-atoms/pagination` entry: 7 styled parts.

## What you supply

- The parts, composed as in the example below: `Pagination`, `PaginationContent`, `PaginationEllipsis`, `PaginationItem`, `PaginationLink`, `PaginationNext`, `PaginationPrevious`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/pagination`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`PaginationLink` (on top of `useRender.ComponentProps<"a">`):

- `size?: ButtonProps["size"]`
- `isActive?: boolean`

`PaginationNext` (on top of `useRender.ComponentProps<"a">`):

- `size?: ButtonProps["size"]`
- `isActive?: boolean`

`PaginationPrevious` (on top of `useRender.ComponentProps<"a">`):

- `size?: ButtonProps["size"]`
- `isActive?: boolean`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-pagination--default)):

```tsx
<Pagination>
  <PaginationContent>
    <PaginationItem>
      <PaginationPrevious href="#" />
    </PaginationItem>
    <PaginationItem>
      <PaginationLink href="#">1</PaginationLink>
    </PaginationItem>
    <PaginationItem>
      <PaginationLink href="#" isActive={true}>
        2
      </PaginationLink>
    </PaginationItem>
    <PaginationItem>
      <PaginationLink href="#">3</PaginationLink>
    </PaginationItem>
    <PaginationItem>
      <PaginationEllipsis />
    </PaginationItem>
    <PaginationItem>
      <PaginationNext href="#" />
    </PaginationItem>
  </PaginationContent>
</Pagination>
```

The full reference (every story, class set and static markup) is design-system/components/pagination.md in the repository.
