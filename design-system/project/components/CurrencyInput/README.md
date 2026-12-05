# CurrencyInput

`CurrencyInput` is the `@tilli.dev/ui-atoms/currency-input` entry: 1 styled part.

## What you supply

- The parts, composed as in the example below: `CurrencyInput`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/currency-input`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-currencyinput--default)):

```tsx
const args = { currency: "USD", defaultValue: 100, locale: "en-US", disabled: false };

<div style={{ width: "300px" }}>
  <label
    htmlFor="currency-default"
    style={{ display: "block", fontSize: "0.8rem", fontWeight: 500 }}
  >
    Amount
  </label>
  <CurrencyInput {...args} id="currency-default" />
</div>
```

The full reference (every story, class set and static markup) is design-system/components/currency-input.md in the repository.
