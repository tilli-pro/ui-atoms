# Autocomplete

`Autocomplete` is the `@tilli.dev/ui-atoms/autocomplete` entry: 15 styled parts built on Base UI's `autocomplete`.

## What you supply

- The parts, composed as in the example below: `Autocomplete`, `AutocompleteClear`, `AutocompleteCollection`, `AutocompleteEmpty`, `AutocompleteGroup`, `AutocompleteGroupLabel`, `AutocompleteInput`, `AutocompleteItem`, `AutocompleteList`, `AutocompletePopup`, `AutocompleteRow`, `AutocompleteSeparator`, `AutocompleteStatus`, `AutocompleteTrigger`, `AutocompleteValue`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/autocomplete`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`AutocompleteInput` (on top of `Omit<BaseUIAutocomplete.Input.Props, "size">`):

- `clearProps?: BaseUIAutocomplete.Clear.Props`
- `ref?: React.Ref<HTMLInputElement>`
- `showClear?: boolean`
- `showTrigger?: boolean`
- `size?: AutocompleteSize`
- `startAddon?: React.ReactNode`
- `triggerProps?: BaseUIAutocomplete.Trigger.Props`

`AutocompletePopup` (on top of `BaseUIAutocomplete.Popup.Props`):

- `align?: BaseUIAutocomplete.Positioner.Props["align"]`
- `alignOffset?: BaseUIAutocomplete.Positioner.Props["alignOffset"]`
- `anchor?: BaseUIAutocomplete.Positioner.Props["anchor"]`
- `portalProps?: BaseUIAutocomplete.Portal.Props`
- `side?: BaseUIAutocomplete.Positioner.Props["side"]`
- `sideOffset?: BaseUIAutocomplete.Positioner.Props["sideOffset"]`

## Variants

- `autocompleteAffordanceVariants` `size`: default (default), sm
- `autocompleteInputVariants` `size`: default (default), sm
- `autocompleteInputVariants` `startAddon`: false (default), true

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-autocomplete--default)):

```tsx
<div className="w-64">
  <Autocomplete items={CITIES}>
    <AutocompleteInput aria-label="City" placeholder="Search cities…" />
    <CityList />
  </Autocomplete>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/autocomplete.md in the repository.
