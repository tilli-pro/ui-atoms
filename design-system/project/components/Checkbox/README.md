# Checkbox

`Checkbox` is the `@tilli.dev/ui-atoms/checkbox` entry: 1 styled part built on Base UI's `checkbox`.

## What you supply

- The parts, composed as in the example below: `Checkbox`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/checkbox`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-checkbox--default)):

```tsx
<div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
  <Checkbox id="terms" />
  <label htmlFor="terms">Accept terms and conditions</label>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/checkbox.md in the repository.
