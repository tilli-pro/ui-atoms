# Tree

`Tree` is the `@tilli.dev/ui-atoms/tree` entry: 4 styled parts built on `@headless-tree/core`.

## What you supply

- The parts, composed as in the example below: `Tree`, `TreeDragLine`, `TreeItem`, `TreeItemLabel`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/tree`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
- In an app, the optional peer `@headless-tree/core`; the bundle already includes it.

## Props this package adds

`Tree` (on top of `React.HTMLAttributes<HTMLDivElement>`):

- `indent?: number`
- `tree?: any`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-tree--default)):

```tsx
<p style={{ color: "var(--muted-foreground)" }}>
  Tree requires @headless-tree/core integration. See package docs.
</p>
```

The full reference (every story, class set and static markup) is design-system/components/tree.md in the repository.
