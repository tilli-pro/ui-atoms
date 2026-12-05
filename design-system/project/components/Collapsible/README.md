# Collapsible

`Collapsible` is the `@tilli.dev/ui-atoms/collapsible` entry: 3 styled parts built on Base UI's `collapsible`.

## What you supply

- The parts, composed as in the example below: `Collapsible`, `CollapsiblePanel`, `CollapsibleTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/collapsible`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-collapsible--default)):

```tsx
<Collapsible style={{ width: "300px" }}>
  <CollapsibleTrigger render={<Button variant="outline" />}>
    Toggle
  </CollapsibleTrigger>
  <CollapsiblePanel>
    <div style={{ padding: "0.5rem" }}>Collapsible content here.</div>
  </CollapsiblePanel>
</Collapsible>
```

The full reference (every story, class set and static markup) is design-system/components/collapsible.md in the repository.
