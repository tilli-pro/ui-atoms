# Progress

`Progress` is the `@tilli.dev/ui-atoms/progress` entry: 5 styled parts built on Base UI's `progress`.

## What you supply

- The parts, composed as in the example below: `Progress`, `ProgressIndicator`, `ProgressLabel`, `ProgressTrack`, `ProgressValue`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/progress`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-progress--default)):

```tsx
const args = { value: 60 };

<div style={{ width: "300px" }}>
  <Progress {...args}>
    <ProgressLabel>Upload progress</ProgressLabel>
    <ProgressTrack>
      <ProgressIndicator />
    </ProgressTrack>
  </Progress>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/progress.md in the repository.
