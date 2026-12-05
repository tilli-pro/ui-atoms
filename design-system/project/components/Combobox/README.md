# Combobox

`Combobox` is the `@tilli.dev/ui-atoms/combobox` entry: 19 styled parts built on Base UI's `combobox`.

## What you supply

- The parts, composed as in the example below: `Combobox`, `ComboboxChip`, `ComboboxChipRemove`, `ComboboxChips`, `ComboboxChipsInput`, `ComboboxClear`, `ComboboxCollection`, `ComboboxEmpty`, `ComboboxGroup`, `ComboboxGroupLabel`, `ComboboxInput`, `ComboboxItem`, `ComboboxList`, `ComboboxPopup`, `ComboboxRow`, `ComboboxSeparator`, `ComboboxStatus`, `ComboboxTrigger`, `ComboboxValue`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/combobox`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`ComboboxChip` (on top of `BaseUICombobox.Chip.Props`):

- `removeProps?: BaseUICombobox.ChipRemove.Props`

`ComboboxChips` (on top of `BaseUICombobox.Chips.Props`):

- `startAddon?: React.ReactNode`

`ComboboxChipsInput` (on top of `Omit<BaseUICombobox.Input.Props, "size">`):

- `ref?: React.Ref<HTMLInputElement>`
- `size?: ComboboxSize`

`ComboboxInput` (on top of `Omit<BaseUICombobox.Input.Props, "size">`):

- `clearProps?: BaseUICombobox.Clear.Props`
- `ref?: React.Ref<HTMLInputElement>`
- `showClear?: boolean`
- `showTrigger?: boolean`
- `size?: ComboboxSize`
- `startAddon?: React.ReactNode`
- `triggerProps?: BaseUICombobox.Trigger.Props`

`ComboboxPopup` (on top of `BaseUICombobox.Popup.Props`):

- `align?: BaseUICombobox.Positioner.Props["align"]`
- `alignOffset?: BaseUICombobox.Positioner.Props["alignOffset"]`
- `anchor?: BaseUICombobox.Positioner.Props["anchor"]`
- `portalProps?: BaseUICombobox.Portal.Props`
- `side?: BaseUICombobox.Positioner.Props["side"]`
- `sideOffset?: BaseUICombobox.Positioner.Props["sideOffset"]`

## Variants

- `comboboxAffordanceVariants` `size`: default (default), sm
- `comboboxChipsInputVariants` `size`: default (default), sm
- `comboboxInputVariants` `size`: default (default), sm
- `comboboxInputVariants` `startAddon`: false (default), true

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-combobox--default)):

```tsx
<div style={{ width: "300px" }}>
  <Combobox>
    <ComboboxInput placeholder="Search fruits..." />
    <ComboboxPopup>
      <ComboboxList>
        {FRUITS.map((fruit) => (
          <ComboboxItem key={fruit} value={fruit}>
            {fruit}
          </ComboboxItem>
        ))}
      </ComboboxList>
    </ComboboxPopup>
  </Combobox>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/combobox.md in the repository.
