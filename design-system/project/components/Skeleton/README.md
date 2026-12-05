# Skeleton

`Skeleton` is the `@tilli.dev/ui-atoms/skeleton` entry: 1 styled part.

## What you supply

- The parts, composed as in the example below: `Skeleton`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/skeleton`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-skeleton--default)):

```tsx
<div
  style={{
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    width: "300px",
  }}
>
  <Skeleton className="h-8 w-full" />
  <Skeleton className="h-4 w-3/4" />
  <Skeleton className="h-4 w-1/2" />
</div>
```

The full reference (every story, class set and static markup) is design-system/components/skeleton.md in the repository.
