# Sidebar

`Sidebar` is the `@tilli.dev/ui-atoms/sidebar` entry: 24 styled parts.

## What you supply

- The parts, composed as in the example below: `Sidebar`, `SidebarContent`, `SidebarFooter`, `SidebarGroup`, `SidebarGroupAction`, `SidebarGroupContent`, `SidebarGroupLabel`, `SidebarHeader`, `SidebarInput`, `SidebarInset`, `SidebarMenu`, `SidebarMenuAction`, `SidebarMenuBadge`, `SidebarMenuButton`, `SidebarMenuItem`, `SidebarMenuSkeleton`, `SidebarMenuSub`, `SidebarMenuSubButton`, `SidebarMenuSubItem`, `SidebarProvider`, `SidebarRail`, `SidebarSeparator`, `SidebarTrigger`, `SidebarTriggerMobile`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/sidebar`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
## Variants

- `sidebarMenuButtonVariants` `size`: default (default), lg, sm
- `sidebarMenuButtonVariants` `variant`: default (default), outline

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-sidebar--default)):

```tsx
<SidebarProvider>
  <div style={{ display: "flex", minHeight: "400px" }}>
    <Sidebar>
      <SidebarHeader>
        <h3 style={{ padding: "0.5rem" }}>App Name</h3>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>Dashboard</SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton>Settings</SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton>Users</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <p style={{ padding: "0.5rem", fontSize: "0.75rem" }}>v1.0.0</p>
      </SidebarFooter>
    </Sidebar>
    <main style={{ flex: 1, padding: "1rem" }}>Main content area</main>
  </div>
</SidebarProvider>
```

The full reference (every story, class set and static markup) is design-system/components/sidebar.md in the repository.
