# Toolbar

`Toolbar` is the `@tilli.dev/ui-atoms/toolbar` entry: 6 styled parts built on Base UI's `toolbar`.

## What you supply

- The parts, composed as in the example below: `Toolbar`, `ToolbarButton`, `ToolbarGroup`, `ToolbarInput`, `ToolbarLink`, `ToolbarSeparator`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/toolbar`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-toolbar--default)):

```tsx
<Toolbar>
  <ToolbarGroup>
    <ToolbarButton>Bold</ToolbarButton>
    <ToolbarButton>Italic</ToolbarButton>
  </ToolbarGroup>
  <ToolbarSeparator />
  <ToolbarGroup>
    <ToolbarLink href="#">Link</ToolbarLink>
  </ToolbarGroup>
</Toolbar>
```

The full reference (every story, class set and static markup) is design-system/components/toolbar.md in the repository.
