# ScrollArea

`ScrollArea` is the `@tilli.dev/ui-atoms/scroll-area` entry: 2 styled parts built on Base UI's `scroll-area`.

## What you supply

- The parts, composed as in the example below: `ScrollArea`, `ScrollBar`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/scroll-area`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-scrollarea--default)):

```tsx
<ScrollArea
  style={{
    height: "200px",
    width: "300px",
    border: "1px solid var(--border)",
    borderRadius: "0.5rem",
    padding: "1rem",
  }}
>
  {Array.from({ length: 20 }, (_, i) => (
    <p key={i} style={{ padding: "0.25rem 0" }}>
      Item {i + 1}
    </p>
  ))}
</ScrollArea>
```

The full reference (every story, class set and static markup) is design-system/components/scroll-area.md in the repository.
