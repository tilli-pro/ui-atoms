# Menu

`Menu` is the `@tilli.dev/ui-atoms/menu` entry: 17 styled parts built on Base UI's `menu`.

## What you supply

- The parts, composed as in the example below: `Menu`, `MenuCheckboxItem`, `MenuCreateHandle`, `MenuGroup`, `MenuGroupLabel`, `MenuItem`, `MenuLinkItem`, `MenuPopup`, `MenuPortal`, `MenuRadioGroup`, `MenuRadioItem`, `MenuSeparator`, `MenuShortcut`, `MenuSub`, `MenuSubPopup`, `MenuSubTrigger`, `MenuTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/menu`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`MenuCheckboxItem` (on top of `BaseUIMenu.CheckboxItem.Props`):

- `variant?: "default" | "switch"` — MNU-4: `switch` swaps the tick for a switch-shaped indicator.

`MenuGroupLabel` (on top of `BaseUIMenu.GroupLabel.Props`):

- `inset?: boolean`

`MenuItem` (on top of `BaseUIMenu.Item.Props`):

- `inset?: boolean`
- `variant?: "default" | "destructive"`

`MenuLinkItem` (on top of `BaseUIMenu.LinkItem.Props`):

- `inset?: boolean`
- `variant?: "default" | "destructive"`

`MenuPopup` (on top of `BaseUIMenu.Popup.Props`):

- `align?: BaseUIMenu.Positioner.Props["align"]`
- `alignOffset?: BaseUIMenu.Positioner.Props["alignOffset"]`
- `anchor?: BaseUIMenu.Positioner.Props["anchor"]`
- `portalProps?: BaseUIMenu.Portal.Props`
- `side?: BaseUIMenu.Positioner.Props["side"]`
- `sideOffset?: BaseUIMenu.Positioner.Props["sideOffset"]`

`MenuSubPopup` (on top of `BaseUIMenu.Popup.Props`):

- `align?: BaseUIMenu.Positioner.Props["align"]`
- `alignOffset?: BaseUIMenu.Positioner.Props["alignOffset"]`
- `sideOffset?: BaseUIMenu.Positioner.Props["sideOffset"]`

`MenuSubTrigger` (on top of `BaseUIMenu.SubmenuTrigger.Props`):

- `inset?: boolean`

## Variants

- `menuCheckboxItemVariants` `variant`: default (default), switch

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-menu--default)):

```tsx
<Menu>
  <MenuTrigger render={<Button variant="outline" />}>Open Menu</MenuTrigger>
  <MenuPopup>
    <MenuGroup>
      <MenuGroupLabel>Actions</MenuGroupLabel>
      <MenuItem>Edit</MenuItem>
      <MenuItem>Duplicate</MenuItem>
    </MenuGroup>
    <MenuSeparator />
    <MenuItem variant="destructive">Delete</MenuItem>
  </MenuPopup>
</Menu>
```

The full reference (every story, class set and static markup) is design-system/components/menu.md in the repository.
