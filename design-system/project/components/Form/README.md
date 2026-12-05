# Form

`Form` is the `@tilli.dev/ui-atoms/form` entry: 1 styled part built on Base UI's `form`.

## What you supply

- The parts, composed as in the example below: `Form`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/form`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-form--default)):

```tsx
<Form
  onSubmit={(e) => e.preventDefault()}
  style={{
    width: "300px",
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  }}
>
  <input
    placeholder="Name"
    style={{
      padding: "0.5rem",
      border: "1px solid var(--border)",
      borderRadius: "0.375rem",
    }}
  />
  <input
    placeholder="Email"
    style={{
      padding: "0.5rem",
      border: "1px solid var(--border)",
      borderRadius: "0.375rem",
    }}
    type="email"
  />
  <button
    style={{
      padding: "0.5rem",
      background: "var(--primary)",
      color: "var(--primary-foreground)",
      borderRadius: "0.375rem",
      border: "none",
    }}
    type="submit"
  >
    Submit
  </button>
</Form>
```

The full reference (every story, class set and static markup) is design-system/components/form.md in the repository.
