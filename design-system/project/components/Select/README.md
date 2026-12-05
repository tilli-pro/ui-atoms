# Select

`Select` is the `@tilli.dev/ui-atoms/select` entry: 10 styled parts built on Base UI's `select`.

## What you supply

- The parts, composed as in the example below: `Select`, `SelectButton`, `SelectGroup`, `SelectGroupLabel`, `SelectItem`, `SelectLabel`, `SelectPopup`, `SelectSeparator`, `SelectTrigger`, `SelectValue`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/select`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`SelectButton` (on top of `useRender.ComponentProps<"button">`):

- `size?: VariantProps<typeof selectTriggerVariants>["size"]`

`SelectPopup` (on top of `BaseUISelect.Popup.Props`):

- `side?: BaseUISelect.Positioner.Props["side"]` — SEL-1: the positioning surface the v2 fork dropped.
- `sideOffset?: BaseUISelect.Positioner.Props["sideOffset"]`
- `align?: BaseUISelect.Positioner.Props["align"]`
- `alignOffset?: BaseUISelect.Positioner.Props["alignOffset"]`
- `alignItemWithTrigger?: BaseUISelect.Positioner.Props["alignItemWithTrigger"]`
- `anchor?: BaseUISelect.Positioner.Props["anchor"]`
- `portalProps?: BaseUISelect.Portal.Props`
- `listProps?: BaseUISelect.List.Props` — Props for the inner scroll box. The styled `SelectPopup` routes its own `className` here, which is what the base does with it.

## Variants

- `selectScrollArrowVariants` `direction`: down, up
- `selectTriggerVariants` `size`: default (default), lg, sm

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-select--default)):

```tsx
<SelectExample />
```

The full reference (every story, class set and static markup) is design-system/components/select.md in the repository.
