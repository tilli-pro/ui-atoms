# Group

`Group` is the `@tilli.dev/ui-atoms/group` entry: 3 styled parts.

## What you supply

- The parts, composed as in the example below: `Group`, `GroupSeparator`, `GroupText`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/group`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`Group` (on top of `React.ComponentProps<"div">`):

- `orientation?: VariantProps<typeof groupVariants>["orientation"]`

## Variants

- `groupVariants` `orientation`: horizontal (default), vertical

## Example

The `Horizontal` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-group--horizontal)):

```tsx
<Group orientation="horizontal">
  <Button variant="outline">Left</Button>
  <GroupSeparator />
  <Button variant="outline">Center</Button>
  <GroupSeparator />
  <Button variant="outline">Right</Button>
</Group>
```

The full reference (every story, class set and static markup) is design-system/components/group.md in the repository.
