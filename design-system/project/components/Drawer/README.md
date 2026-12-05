# Drawer

`Drawer` is the `@tilli.dev/ui-atoms/drawer` entry: 25 styled parts built on Base UI's `checkbox`, `drawer`, `radio`, `radio-group`.

## What you supply

- The parts, composed as in the example below: `Drawer`, `DrawerBackdrop`, `DrawerBar`, `DrawerClose`, `DrawerContent`, `DrawerCreateHandle`, `DrawerDescription`, `DrawerFooter`, `DrawerHeader`, `DrawerMenu`, `DrawerMenuCheckboxItem`, `DrawerMenuGroup`, `DrawerMenuGroupLabel`, `DrawerMenuItem`, `DrawerMenuRadioGroup`, `DrawerMenuRadioItem`, `DrawerMenuSeparator`, `DrawerMenuTrigger`, `DrawerPanel`, `DrawerPopup`, `DrawerPortal`, `DrawerSwipeArea`, `DrawerTitle`, `DrawerTrigger`, `DrawerViewport`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/drawer`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`Drawer` (on top of `BaseUIDrawer.Root.Props`):

- `position?: DrawerPosition`

`DrawerBar` (on top of `useRender.ComponentProps<"div">`):

- `position?: DrawerPosition`

`DrawerFooter` (on top of `useRender.ComponentProps<"div">`):

- `variant?: "bare" | "default"`
- `allowSelection?: boolean`

`DrawerHeader` (on top of `useRender.ComponentProps<"div">`):

- `allowSelection?: boolean` — When false the header is drag-only; when true it wraps in `DrawerContent` so text inside it can be selected.

`DrawerMenuCheckboxItem` (on top of `BaseUICheckbox.Root.Props`):

- `variant?: "default" | "switch"`

`DrawerMenuItem` (on top of `useRender.ComponentProps<"button">`):

- `variant?: "default" | "destructive"`

`DrawerPanel` (on top of `useRender.ComponentProps<"div">`):

- `allowSelection?: boolean`
- `scrollFade?: boolean`
- `scrollable?: boolean`

`DrawerPopup` (on top of `BaseUIDrawer.Popup.Props`):

- `portalProps?: BaseUIDrawer.Portal.Props`
- `position?: DrawerPosition`
- `showBar?: boolean` — Renders the drag bar that tells a touch user the sheet is swipeable.
- `showCloseButton?: boolean` — Renders the top-end close control.
- `variant?: DrawerVariant`

`DrawerSwipeArea` (on top of `BaseUIDrawer.SwipeArea.Props`):

- `position?: DrawerPosition`

`DrawerViewport` (on top of `BaseUIDrawer.Viewport.Props`):

- `position?: DrawerPosition`
- `variant?: DrawerVariant`

## Variants

- `drawerBarVariants` `position`: bottom (default), left, right, top
- `drawerFooterVariants` `allowSelection`: false, true (default)
- `drawerFooterVariants` `variant`: bare, default (default)
- `drawerHeaderVariants` `allowSelection`: false (default), true
- `drawerMenuCheckboxItemVariants` `variant`: default (default), switch
- `drawerPanelVariants` `allowSelection`: false, true (default)
- `drawerPopupVariants` `position`: bottom (default), left, right, top
- `drawerPopupVariants` `variant`: default (default), inset, straight
- `drawerSwipeAreaVariants` `position`: bottom (default), left, right, top
- `drawerViewportVariants` `position`: bottom (default), left, right, top
- `drawerViewportVariants` `variant`: default (default), inset, straight

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-drawer--default)):

```tsx
<Drawer>
  <DrawerTrigger render={<Button variant="outline" />}>
    Open Drawer
  </DrawerTrigger>
  <DrawerPopup>
    <DrawerHeader>
      <DrawerTitle>Drawer Title</DrawerTitle>
      <DrawerDescription>Drawer description text.</DrawerDescription>
    </DrawerHeader>
    <div style={{ padding: "1rem" }}>Drawer content here.</div>
    <DrawerFooter>
      <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
    </DrawerFooter>
  </DrawerPopup>
</Drawer>
```

The full reference (every story, class set and static markup) is design-system/components/drawer.md in the repository.
