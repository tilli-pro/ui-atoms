# Field

`Field` is the `@tilli.dev/ui-atoms/field` entry: 7 styled parts built on Base UI's `field`.

## What you supply

- The parts, composed as in the example below: `Field`, `FieldControl`, `FieldDescription`, `FieldError`, `FieldItem`, `FieldLabel`, `FieldValidity`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/field`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-field--default)):

```tsx
<Field style={{ width: "300px" }}>
  <FieldLabel>Email</FieldLabel>
  <FieldControl
    render={
      <input
        placeholder="name@example.com"
        style={{
          width: "100%",
          padding: "0.5rem",
          border: "1px solid var(--border)",
          borderRadius: "0.375rem",
        }}
        type="email"
      />
    }
  />
  <FieldDescription>We'll never share your email.</FieldDescription>
</Field>
```

The full reference (every story, class set and static markup) is design-system/components/field.md in the repository.
