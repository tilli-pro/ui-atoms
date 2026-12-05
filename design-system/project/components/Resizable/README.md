# Resizable

`Resizable` is the `@tilli.dev/ui-atoms/resizable` entry: 4 styled parts built on `react-resizable-panels`.

## What you supply

- The parts, composed as in the example below: `ResizableHandle`, `ResizableHandleGrip`, `ResizablePanel`, `ResizablePanelGroup`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/resizable`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
- In an app, the optional peer `react-resizable-panels`; the bundle already includes it.

## Props this package adds

`ResizableHandle` (on top of `ResizablePrimitive.SeparatorProps`):

- `withHandle?: boolean` — Shows the grip in the middle of the line.

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-resizable--default)):

```tsx
<div style={{ width: "500px", height: "200px" }}>
  <ResizablePanelGroup orientation="horizontal">
    <ResizablePanel defaultSize="50%">
      <div style={{ padding: "1rem", height: "100%" }}>Panel One</div>
    </ResizablePanel>
    <ResizableHandle withHandle={true} />
    <ResizablePanel defaultSize="50%">
      <div style={{ padding: "1rem", height: "100%" }}>Panel Two</div>
    </ResizablePanel>
  </ResizablePanelGroup>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/resizable.md in the repository.
