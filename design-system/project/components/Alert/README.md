# Alert

`Alert` is the `@tilli.dev/ui-atoms/alert` entry: 4 styled parts.

## What you supply

- The parts, composed as in the example below: `Alert`, `AlertAction`, `AlertDescription`, `AlertTitle`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/alert`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Variants

- `alertVariants` `variant`: default (default), error, info, success, warning

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-alert--default)):

```tsx
<Alert>
  <AlertTitle>Default Alert</AlertTitle>
  <AlertDescription>This is a default alert message.</AlertDescription>
</Alert>
```

The full reference (every story, class set and static markup) is design-system/components/alert.md in the repository.
