# Calendar

`Calendar` is the `@tilli.dev/ui-atoms/calendar` entry: 2 styled parts built on `@daypicker/react`.

## What you supply

- The parts, composed as in the example below: `Calendar`, `CalendarTime`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/calendar`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
- In an app, the optional peer `@daypicker/react`; the bundle already includes it.

## Props this package adds

`CalendarTime` (on top of `Omit<FieldPrimitiveProps, "children" | "defaultValue" | "onChange">`):

- `value?: string` — The time on a 24-hour clock, `"HH:mm"`, or `""` for none. Controlled when set.
- `defaultValue?: string` — The initial time when uncontrolled. Default `""`.
- `onValueChange?: (value: string) => void` — Called with each committed time, always a complete and valid `"HH:mm"`.
- `label?: React.ReactNode` — The visible label, which is also the input's accessible name. Default `"Time"`.

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-calendar--default)):

```tsx
<Calendar />
```

The full reference (every story, class set and static markup) is design-system/components/calendar.md in the repository.
