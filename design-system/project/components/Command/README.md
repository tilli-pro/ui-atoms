# Command

`Command` is the `@tilli.dev/ui-atoms/command` entry: 19 styled parts built on Base UI's `dialog`.

## What you supply

- The parts, composed as in the example below: `Command`, `CommandCollection`, `CommandCreateHandle`, `CommandDialog`, `CommandDialogBackdrop`, `CommandDialogPopup`, `CommandDialogPortal`, `CommandDialogTrigger`, `CommandDialogViewport`, `CommandEmpty`, `CommandFooter`, `CommandGroup`, `CommandGroupLabel`, `CommandInput`, `CommandItem`, `CommandList`, `CommandPanel`, `CommandSeparator`, `CommandShortcut`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/command`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`CommandDialogPopup` (on top of `BaseUIDialog.Popup.Props`):

- `portalProps?: BaseUIDialog.Portal.Props`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-command--default)):

```tsx
<div
  style={{
    width: "350px",
    border: "1px solid var(--border)",
    borderRadius: "0.5rem",
  }}
>
  <Command>
    <CommandInput placeholder="Type a command..." />
    {/* a11y: `CommandEmpty` renders `role="status"`, which
        `aria-required-children` forbids as a child of `CommandList`'s
        `role="listbox"` (option/group only) — it belongs as a sibling,
        not nested inside the list, unlike the old cmdk API this was
        ported from. */}
    <CommandEmpty>No results found.</CommandEmpty>
    <CommandList>
      <CommandGroup>
        <CommandGroupLabel>Actions</CommandGroupLabel>
        <CommandItem>Search</CommandItem>
        <CommandItem>Settings</CommandItem>
        <CommandItem>Profile</CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup>
        <CommandGroupLabel>Help</CommandGroupLabel>
        <CommandItem>Documentation</CommandItem>
        <CommandItem>Support</CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/command.md in the repository.
