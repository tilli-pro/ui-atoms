# SpinningText

`SpinningText` is the `@tilli.dev/ui-atoms/spinning-text` entry: 1 styled part built on `motion`.

## When to use

- The ring is absolutely positioned around its centre, so give it room.

## What you supply

- The parts, composed as in the example below: `SpinningText`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/spinning-text`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
- In an app, the optional peer `motion`; the bundle already includes it.

## Props this package adds

`SpinningText` (on top of `ComponentPropsWithoutRef<"div">`):

- `children: string | string[]`
- `duration?: number`
- `reverse?: boolean`
- `radius?: number`
- `transition?: Transition`
- `variants?: { container?: Variants; item?: Variants; }`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-spinningtext--default)):

```tsx
<SpinningText>secure payments • fast payouts • </SpinningText>
```

The full reference (every story, class set and static markup) is design-system/components/spinning-text.md in the repository.
