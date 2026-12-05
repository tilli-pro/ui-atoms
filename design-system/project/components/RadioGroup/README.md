# RadioGroup

`RadioGroup` is the `@tilli.dev/ui-atoms/radio-group` entry: 2 styled parts built on Base UI's `radio`, `radio-group`.

## What you supply

- The parts, composed as in the example below: `Radio`, `RadioGroup`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/radio-group`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-radiogroup--default)):

```tsx
<RadioGroup defaultValue="option1">
  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
      <Radio id="radio-option1" value="option1" />
      <label htmlFor="radio-option1">Option 1</label>
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
      <Radio id="radio-option2" value="option2" />
      <label htmlFor="radio-option2">Option 2</label>
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
      <Radio id="radio-option3" value="option3" />
      <label htmlFor="radio-option3">Option 3</label>
    </div>
  </div>
</RadioGroup>
```

The full reference (every story, class set and static markup) is design-system/components/radio-group.md in the repository.
