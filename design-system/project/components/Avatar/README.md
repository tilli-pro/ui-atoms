# Avatar

`Avatar` is the `@tilli.dev/ui-atoms/avatar` entry: 5 styled parts built on Base UI's `avatar`.

## What you supply

- The parts, composed as in the example below: `Avatar`, `AvatarFallback`, `AvatarGroup`, `AvatarGroupCount`, `AvatarImage`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/avatar`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`AvatarGroup` (on top of `React.ComponentProps<"div">`):

- `topmost?: "first" | "last"` — Which end of the row sits on top of its neighbours.

## Variants

- `avatarGroupVariants` `topmost`: first (default), last

## Example

The `WithImage` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-avatar--with-image)):

```tsx
<Avatar>
  <AvatarImage
    alt="User"
    src="https://avatars.githubusercontent.com/u/2670350"
  />
  <AvatarFallback>JD</AvatarFallback>
</Avatar>
```

The full reference (every story, class set and static markup) is design-system/components/avatar.md in the repository.
