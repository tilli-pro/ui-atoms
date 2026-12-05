# Fieldset

`Fieldset` is the `@tilli.dev/ui-atoms/fieldset` entry: 2 styled parts built on Base UI's `fieldset`.

## What you supply

- The parts, composed as in the example below: `Fieldset`, `FieldsetLegend`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/fieldset`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-fieldset--default)):

```tsx
<Fieldset style={{ width: "300px" }}>
  <FieldsetLegend>Personal Information</FieldsetLegend>
  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
    <input
      placeholder="First name"
      style={{
        padding: "0.5rem",
        border: "1px solid var(--border)",
        borderRadius: "0.375rem",
      }}
    />
    <input
      placeholder="Last name"
      style={{
        padding: "0.5rem",
        border: "1px solid var(--border)",
        borderRadius: "0.375rem",
      }}
    />
  </div>
</Fieldset>
```

The full reference (every story, class set and static markup) is design-system/components/fieldset.md in the repository.
