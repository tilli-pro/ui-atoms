# NumberTicker

`NumberTicker` is the `@tilli.dev/ui-atoms/number-ticker` entry: 1 styled part built on `motion`.

## What you supply

- The parts, composed as in the example below: `NumberTicker`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/number-ticker`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
- In an app, the optional peer `motion`; the bundle already includes it.

## Props this package adds

`NumberTicker` (on top of `ComponentPropsWithoutRef<"span">`):

- `value: number`
- `startValue?: number`
- `direction?: "up" | "down"`
- `delay?: number`
- `decimalPlaces?: number`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-numberticker--default)):

```tsx
<NumberTicker value={1234} decimalPlaces={0} direction="up" />
```

The full reference (every story, class set and static markup) is design-system/components/number-ticker.md in the repository.
