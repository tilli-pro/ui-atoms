# Tabs

`Tabs` is the `@tilli.dev/ui-atoms/tabs` entry: 4 styled parts built on Base UI's `tabs`.

## What you supply

- The parts, composed as in the example below: `Tabs`, `TabsList`, `TabsPanel`, `TabsTab`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/tabs`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`TabsList` (on top of `BaseUITabs.List.Props`):

- `variant?: TabsVariant`
- `size?: TabsSize` — TAB-2: shared with every tab below through `TabsListContext`.

`TabsTab` (on top of `BaseUITabs.Tab.Props`):

- `size?: TabsSize`

## Variants

- `tabsIndicatorVariants` `variant`: default (default), underline
- `tabsListVariants` `variant`: default (default), underline

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-tabs--default)):

```tsx
<Tabs defaultValue="tab1" style={{ width: "400px" }}>
  <TabsList>
    <TabsTab value="tab1">Tab 1</TabsTab>
    <TabsTab value="tab2">Tab 2</TabsTab>
    <TabsTab value="tab3">Tab 3</TabsTab>
  </TabsList>
  <TabsPanel value="tab1">
    <p style={{ padding: "1rem" }}>Content for tab 1</p>
  </TabsPanel>
  <TabsPanel value="tab2">
    <p style={{ padding: "1rem" }}>Content for tab 2</p>
  </TabsPanel>
  <TabsPanel value="tab3">
    <p style={{ padding: "1rem" }}>Content for tab 3</p>
  </TabsPanel>
</Tabs>
```

The full reference (every story, class set and static markup) is design-system/components/tabs.md in the repository.
