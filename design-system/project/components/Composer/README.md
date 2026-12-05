# Composer

`Composer` is the `@tilli.dev/ui-atoms/composer` entry: 10 styled parts built on Base UI's `button`, `popover`.

## What you supply

- The parts, composed as in the example below: `Composer`, `ComposerActionGroup`, `ComposerActions`, `ComposerInput`, `ComposerItem`, `ComposerList`, `ComposerPopup`, `ComposerStatus`, `ComposerSubmit`, `ComposerToken`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/composer`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-composer--default)):

```tsx
<ComposerDemo />
```

The full reference (every story, class set and static markup) is design-system/components/composer.md in the repository.
