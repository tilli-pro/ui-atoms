# AspectRatio

`AspectRatio` is the `@tilli.dev/ui-atoms/aspect-ratio` entry: 1 styled part.

## What you supply

- The parts, composed as in the example below: `AspectRatio`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/aspect-ratio`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`AspectRatio` (on top of `useRender.ComponentProps<"div">`):

- `ratio?: number`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-aspectratio--default)):

```tsx
<div style={{ width: "300px" }}>
  <AspectRatio ratio={16 / 9}>
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "var(--muted)",
        borderRadius: "0.5rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      16:9
    </div>
  </AspectRatio>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/aspect-ratio.md in the repository.
