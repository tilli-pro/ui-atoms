# NumberField

`NumberField` is the `@tilli.dev/ui-atoms/number-field` entry: 6 styled parts built on Base UI's `number-field`.

## What you supply

- The parts, composed as in the example below: `NumberField`, `NumberFieldDecrement`, `NumberFieldGroup`, `NumberFieldIncrement`, `NumberFieldInput`, `NumberFieldScrubArea`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/number-field`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-numberfield--default)):

```tsx
<div>
  <label
    htmlFor="number-field-default"
    style={{ display: "block", fontSize: "0.8rem", fontWeight: 500 }}
  >
    Quantity
  </label>
  <NumberField defaultValue={5} id="number-field-default">
    <NumberFieldGroup>
      <NumberFieldDecrement />
      <NumberFieldInput />
      <NumberFieldIncrement />
    </NumberFieldGroup>
  </NumberField>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/number-field.md in the repository.
