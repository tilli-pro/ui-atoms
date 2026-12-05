# Tooltip

`Tooltip` is the `@tilli.dev/ui-atoms/tooltip` entry: 5 styled parts built on Base UI's `tooltip`.

## What you supply

- The parts, composed as in the example below: `Tooltip`, `TooltipCreateHandle`, `TooltipPopup`, `TooltipProvider`, `TooltipTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/tooltip`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`TooltipPopup` (on top of `BaseUITooltip.Popup.Props`):

- `align?: BaseUITooltip.Positioner.Props["align"]`
- `side?: BaseUITooltip.Positioner.Props["side"]`
- `sideOffset?: BaseUITooltip.Positioner.Props["sideOffset"]`
- `anchor?: BaseUITooltip.Positioner.Props["anchor"]`
- `portalProps?: BaseUITooltip.Portal.Props`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-tooltip--default)):

```tsx
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger render={<Button variant="outline" />}>
      Hover me
    </TooltipTrigger>
    <TooltipPopup>Tooltip content</TooltipPopup>
  </Tooltip>
</TooltipProvider>
```

The full reference (every story, class set and static markup) is design-system/components/tooltip.md in the repository.
