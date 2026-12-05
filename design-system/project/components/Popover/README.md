# Popover

`Popover` is the `@tilli.dev/ui-atoms/popover` entry: 7 styled parts built on Base UI's `popover`.

## What you supply

- The parts, composed as in the example below: `Popover`, `PopoverClose`, `PopoverCreateHandle`, `PopoverDescription`, `PopoverPopup`, `PopoverTitle`, `PopoverTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/popover`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`PopoverPopup` (on top of `BaseUIPopover.Popup.Props`):

- `tooltipStyle?: boolean` — Renders the popup at tooltip density (narrower padding, smaller text).
- `align?: BaseUIPopover.Positioner.Props["align"]`
- `alignOffset?: BaseUIPopover.Positioner.Props["alignOffset"]`
- `anchor?: BaseUIPopover.Positioner.Props["anchor"]`
- `portalProps?: BaseUIPopover.Portal.Props`
- `side?: BaseUIPopover.Positioner.Props["side"]`
- `sideOffset?: BaseUIPopover.Positioner.Props["sideOffset"]`

## Variants

- `popoverPopupVariants` `tooltipStyle`: false (default), true
- `popoverViewportVariants` `tooltipStyle`: false (default), true

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-popover--default)):

```tsx
<Popover>
  <PopoverTrigger render={<Button variant="outline" />}>
    Open Popover
  </PopoverTrigger>
  <PopoverPopup>
    <p style={{ padding: "0.5rem" }}>Popover content goes here.</p>
  </PopoverPopup>
</Popover>
```

The full reference (every story, class set and static markup) is design-system/components/popover.md in the repository.
