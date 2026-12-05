# Timeline

`Timeline` is the `@tilli.dev/ui-atoms/timeline` entry: 8 styled parts.

## What you supply

- The parts, composed as in the example below: `Timeline`, `TimelineContent`, `TimelineDate`, `TimelineHeader`, `TimelineIndicator`, `TimelineItem`, `TimelineSeparator`, `TimelineTitle`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/timeline`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`Timeline` (on top of `React.HTMLAttributes<HTMLDivElement>`):

- `defaultValue?: number`
- `value?: number`
- `onValueChange?: (value: number) => void`
- `orientation?: "horizontal" | "vertical"`

`TimelineIndicator` (on top of `React.HTMLAttributes<HTMLDivElement>`):

- `asChild?: boolean`

`TimelineItem` (on top of `React.HTMLAttributes<HTMLDivElement>`):

- `step: number`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-timeline--default)):

```tsx
<Timeline defaultValue={2} style={{ width: "400px" }}>
  <TimelineItem step={1}>
    <TimelineHeader>
      <TimelineIndicator />
      <TimelineTitle>Created</TimelineTitle>
      <TimelineDate>Jan 1, 2026</TimelineDate>
    </TimelineHeader>
    <TimelineContent>Account was created.</TimelineContent>
    <TimelineSeparator />
  </TimelineItem>
  <TimelineItem step={2}>
    <TimelineHeader>
      <TimelineIndicator />
      <TimelineTitle>Verified</TimelineTitle>
      <TimelineDate>Jan 5, 2026</TimelineDate>
    </TimelineHeader>
    <TimelineContent>Email verified.</TimelineContent>
    <TimelineSeparator />
  </TimelineItem>
  <TimelineItem step={3}>
    <TimelineHeader>
      <TimelineIndicator />
      <TimelineTitle>Active</TimelineTitle>
      <TimelineDate>Jan 10, 2026</TimelineDate>
    </TimelineHeader>
    <TimelineContent>Account activated.</TimelineContent>
  </TimelineItem>
</Timeline>
```

The full reference (every story, class set and static markup) is design-system/components/timeline.md in the repository.
