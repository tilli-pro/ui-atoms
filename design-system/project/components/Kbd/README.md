# Kbd

`Kbd` is the `@tilli.dev/ui-atoms/kbd` entry: 2 styled parts.

## What you supply

- The parts, composed as in the example below: `Kbd`, `KbdGroup`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/kbd`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Single` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-kbd--single)):

```tsx
<Kbd>⌘</Kbd>
```

The full reference (every story, class set and static markup) is design-system/components/kbd.md in the repository.
