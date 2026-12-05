# Meter

`Meter` is the `@tilli.dev/ui-atoms/meter` entry: 5 styled parts built on Base UI's `meter`.

## What you supply

- The parts, composed as in the example below: `Meter`, `MeterIndicator`, `MeterLabel`, `MeterTrack`, `MeterValue`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/meter`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-meter--default)):

```tsx
const args = { value: 60 };

<div style={{ width: "300px" }}>
  <Meter {...args}>
    <MeterLabel>Storage</MeterLabel>
    <MeterValue />
    <MeterTrack>
      <MeterIndicator />
    </MeterTrack>
  </Meter>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/meter.md in the repository.
