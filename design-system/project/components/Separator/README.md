# Separator

`Separator` is the `@tilli.dev/ui-atoms/separator` entry: 1 styled part built on Base UI's `separator`.

## What you supply

- The parts, composed as in the example below: `Separator`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/separator`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Horizontal` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-separator--horizontal)):

```tsx
<div style={{ width: "300px" }}>
  <p>Content above</p>
  <Separator />
  <p>Content below</p>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/separator.md in the repository.
