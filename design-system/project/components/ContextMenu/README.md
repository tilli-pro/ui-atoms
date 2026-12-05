# ContextMenu

`ContextMenu` is the `@tilli.dev/ui-atoms/context-menu` entry: 16 styled parts built on Base UI's `context-menu`.

## What you supply

- The parts, composed as in the example below: `ContextMenu`, `ContextMenuCheckboxItem`, `ContextMenuGroup`, `ContextMenuGroupLabel`, `ContextMenuItem`, `ContextMenuLinkItem`, `ContextMenuPopup`, `ContextMenuPortal`, `ContextMenuRadioGroup`, `ContextMenuRadioItem`, `ContextMenuSeparator`, `ContextMenuShortcut`, `ContextMenuSub`, `ContextMenuSubPopup`, `ContextMenuSubTrigger`, `ContextMenuTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/context-menu`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`ContextMenuCheckboxItem` (on top of `BaseUIContextMenu.CheckboxItem.Props`):

- `variant?: "default" | "switch"`

`ContextMenuGroupLabel` (on top of `BaseUIContextMenu.GroupLabel.Props`):

- `inset?: boolean`

`ContextMenuItem` (on top of `BaseUIContextMenu.Item.Props`):

- `inset?: boolean`
- `variant?: "default" | "destructive"`

`ContextMenuLinkItem` (on top of `BaseUIContextMenu.LinkItem.Props`):

- `inset?: boolean`
- `variant?: "default" | "destructive"`

`ContextMenuPopup` (on top of `BaseUIContextMenu.Popup.Props`):

- `align?: BaseUIContextMenu.Positioner.Props["align"]`
- `alignOffset?: BaseUIContextMenu.Positioner.Props["alignOffset"]`
- `anchor?: BaseUIContextMenu.Positioner.Props["anchor"]`
- `portalProps?: BaseUIContextMenu.Portal.Props`
- `side?: BaseUIContextMenu.Positioner.Props["side"]`
- `sideOffset?: BaseUIContextMenu.Positioner.Props["sideOffset"]`

`ContextMenuSubPopup` (on top of `BaseUIContextMenu.Popup.Props`):

- `align?: BaseUIContextMenu.Positioner.Props["align"]`
- `alignOffset?: BaseUIContextMenu.Positioner.Props["alignOffset"]`
- `sideOffset?: BaseUIContextMenu.Positioner.Props["sideOffset"]`

`ContextMenuSubTrigger` (on top of `BaseUIContextMenu.SubmenuTrigger.Props`):

- `inset?: boolean`

## Variants

- `contextMenuCheckboxItemVariants` `variant`: default (default), switch

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-contextmenu--default)):

```tsx
<ContextMenu>
  <Area />
  <ContextMenuPopup>
    <ContextMenuItem>
      Copy <ContextMenuShortcut>⌘C</ContextMenuShortcut>
    </ContextMenuItem>
    <ContextMenuItem>
      Paste <ContextMenuShortcut>⌘V</ContextMenuShortcut>
    </ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem variant="destructive">Delete</ContextMenuItem>
  </ContextMenuPopup>
</ContextMenu>
```

The full reference (every story, class set and static markup) is design-system/components/context-menu.md in the repository.
