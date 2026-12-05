# SegmentedControl

`SegmentedControl` is the `@tilli.dev/ui-atoms/segmented-control` entry: 2 styled parts.

## When to use

- A segmented control is a look, not a behaviour: the element passed to `render` supplies the semantics and the state. Radio group for one required value, toggle group for a filter that can be cleared, `<nav>` and links for navigation. Behaviour props go on the rendered element.

## What you supply

- The parts, composed as in the example below: `SegmentedControl`, `SegmentedControlItem`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/segmented-control`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`SegmentedControl` (on top of `useRender.ComponentProps<"div">`):

- `size?: SegmentedControlSize` — Structural: mirrored onto `data-size` and shared with every item.

`SegmentedControlItem` (on top of `useRender.ComponentProps<"button">`):

- `size?: SegmentedControlSize` — Overrides the control's `size` for this item alone.

## Variants

- `segmentedControlItemVariants` `size`: default (default), lg, sm

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-segmentedcontrol--default)):

```tsx
<Periods />
```

The full reference (every story, class set and static markup) is design-system/components/segmented-control.md in the repository.
