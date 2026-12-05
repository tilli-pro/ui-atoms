# CheckboxGroup

`CheckboxGroup` is the `@tilli.dev/ui-atoms/checkbox-group` entry: 1 styled part built on Base UI's `checkbox-group`.

## What you supply

- The parts, composed as in the example below: `CheckboxGroup`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/checkbox-group`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-checkboxgroup--default)):

```tsx
<CheckboxGroup aria-label="Notification channels" defaultValue={["email"]}>
  <Options />
</CheckboxGroup>
```

The full reference (every story, class set and static markup) is design-system/components/checkbox-group.md in the repository.
