# InputGroup

`InputGroup` is the `@tilli.dev/ui-atoms/input-group` entry: 5 styled parts.

## What you supply

- The parts, composed as in the example below: `InputGroup`, `InputGroupAddon`, `InputGroupInput`, `InputGroupText`, `InputGroupTextarea`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/input-group`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`InputGroupAddon` (on top of `React.ComponentProps<"div">`):

- `align?: VariantProps<typeof inputGroupAddonVariants>["align"]`

## Variants

- `inputGroupAddonVariants` `align`: block-end, block-start, inline-end, inline-start (default)

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-inputgroup--default)):

```tsx
<div style={{ width: "300px" }}>
  <InputGroup>
    <InputGroupAddon align="inline-start">$</InputGroupAddon>
    <InputGroupInput placeholder="0.00" />
    <InputGroupAddon align="inline-end">USD</InputGroupAddon>
  </InputGroup>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/input-group.md in the repository.
