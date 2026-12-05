# Slider

`Slider` is the `@tilli.dev/ui-atoms/slider` entry: 2 styled parts built on Base UI's `slider`.

## What you supply

- The parts, composed as in the example below: `Slider`, `SliderValue`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/slider`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-slider--default)):

```tsx
const args = { defaultValue: [50], min: 0, max: 100 };

<div style={{ width: "300px" }}>
  <Slider aria-label="Value" {...args} />
</div>
```

The full reference (every story, class set and static markup) is design-system/components/slider.md in the repository.
