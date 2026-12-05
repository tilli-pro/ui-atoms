# Frame

`Frame` is the `@tilli.dev/ui-atoms/frame` entry: 6 styled parts.

## What you supply

- The parts, composed as in the example below: `Frame`, `FrameDescription`, `FrameFooter`, `FrameHeader`, `FramePanel`, `FrameTitle`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/frame`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-frame--default)):

```tsx
<Frame style={{ width: "400px" }}>
  <FrameHeader>
    <FrameTitle>Frame Title</FrameTitle>
    <FrameDescription>Frame description text.</FrameDescription>
  </FrameHeader>
  <FramePanel>
    <p>Frame content area.</p>
  </FramePanel>
  <FrameFooter>
    <p>Frame footer</p>
  </FrameFooter>
</Frame>
```

The full reference (every story, class set and static markup) is design-system/components/frame.md in the repository.
