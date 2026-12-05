# Table

`Table` is the `@tilli.dev/ui-atoms/table` entry: 8 styled parts.

## What you supply

- The parts, composed as in the example below: `Table`, `TableBody`, `TableCaption`, `TableCell`, `TableFooter`, `TableHead`, `TableHeader`, `TableRow`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/table`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`Table` (on top of `React.ComponentProps<"table">`):

- `variant?: TableVariant`
- `render?: useRender.ComponentProps<"div">["render"]`
- `containerProps?: React.ComponentProps<"div">` — Props for the scroll container that wraps the `<table>`.

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-table--default)):

```tsx
<InvoiceTable />
```

The full reference (every story, class set and static markup) is design-system/components/table.md in the repository.
