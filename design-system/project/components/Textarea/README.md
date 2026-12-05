# Textarea

`Textarea` is the `@tilli.dev/ui-atoms/textarea` entry: 1 styled part built on Base UI's `field`.

## What you supply

- The parts, composed as in the example below: `Textarea`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/textarea`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Variants

- `textareaVariants` `size`: default (default), lg, sm

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-textarea--default)):

```tsx
const args = { placeholder: "Type your message...", size: "default", disabled: false };

<div style={{ width: "300px" }}>
  <Textarea {...args} />
</div>
```

The full reference (every story, class set and static markup) is design-system/components/textarea.md in the repository.
