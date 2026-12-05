# ToggleGroup

`ToggleGroup` is the `@tilli.dev/ui-atoms/toggle-group` entry: 3 styled parts built on Base UI's `toggle-group`.

## What you supply

- The parts, composed as in the example below: `ToggleGroup`, `ToggleGroupItem`, `ToggleGroupSeparator`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/toggle-group`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`ToggleGroup` (on top of `BaseUIToggleGroup.Props`):

- `size?: ToggleSize` — Structural: mirrored onto `data-size` and shared with every item.
- `variant?: ToggleVariant` — Structural: mirrored onto `data-variant` and shared with every item.

`ToggleGroupItem` (on top of `TogglePrimitiveProps`):

- `size?: ToggleSize`
- `variant?: ToggleVariant`

## Variants

- `toggleGroupVariants` `orientation`: horizontal (default), vertical
- `toggleGroupVariants` `variant`: default (default), outline

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-togglegroup--default)):

```tsx
<ToggleGroup multiple={true}>
  <ToggleGroupItem value="a">A</ToggleGroupItem>
  <ToggleGroupItem value="b">B</ToggleGroupItem>
  <ToggleGroupItem value="c">C</ToggleGroupItem>
</ToggleGroup>
```

The full reference (every story, class set and static markup) is design-system/components/toggle-group.md in the repository.
