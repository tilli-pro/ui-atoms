# Input

`Input` is the `@tilli.dev/ui-atoms/input` entry: 1 styled part built on Base UI's `input`.

## What you supply

- The parts, composed as in the example below: `Input`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/input`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Variants

- `inputVariants` `size`: default (default), lg, sm

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-input--default)):

```tsx
<Input placeholder="Enter text..." unstyled={false} size="default" disabled={false} />
```

The full reference (every story, class set and static markup) is design-system/components/input.md in the repository.
