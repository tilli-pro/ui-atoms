# Card

`Card` is the `@tilli.dev/ui-atoms/card` entry: 13 styled parts.

## What you supply

- The parts, composed as in the example below: `Card`, `CardAction`, `CardDescription`, `CardFooter`, `CardFrame`, `CardFrameAction`, `CardFrameDescription`, `CardFrameFooter`, `CardFrameHeader`, `CardFrameTitle`, `CardHeader`, `CardPanel`, `CardTitle`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/card`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-card--default)):

```tsx
<Card style={{ width: "350px" }}>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
    <CardDescription>Card description goes here.</CardDescription>
  </CardHeader>
  <CardPanel>
    <p>Card content area.</p>
  </CardPanel>
  <CardFooter>
    <p>Card footer</p>
  </CardFooter>
</Card>
```

The full reference (every story, class set and static markup) is design-system/components/card.md in the repository.
