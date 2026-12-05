---
"@tilli.dev/ui-atoms": minor
---

**`./segmented-control` (breaking for its users):** it is now coss's segmented control. The component published since 1.0.0
under that name was our own data-driven radiogroup (`options` / `value` / `onChange`) and
had nothing to do with the coss item; it is removed, with no alias.

The new component is a styling shell with a sliding indicator and no state of its own. The
element passed to `render` supplies the semantics and the state, so choose it from the
interaction: radio group primitives for one required value, toggle group primitives for a
filter that can be cleared, `<nav>` and links for navigation. Behaviour props go on the
rendered element, not on `SegmentedControl` or `SegmentedControlItem`.

```tsx
// before
<SegmentedControl
  ariaLabelledBy="period-label"
  onChange={setPeriod}
  options={[
    { label: "Day", value: "day" },
    { label: "Week", value: "week" },
  ]}
  value={period}
/>

// after
import { Radio } from "@base-ui/react/radio";
import { RadioGroupPrimitive } from "@tilli.dev/ui-atoms/radio-group";

<SegmentedControl
  aria-labelledby="period-label"
  render={<RadioGroupPrimitive onValueChange={setPeriod} value={period} />}
>
  <SegmentedControlItem render={<Radio.Root value="day" />}>Day</SegmentedControlItem>
  <SegmentedControlItem render={<Radio.Root value="week" />}>Week</SegmentedControlItem>
</SegmentedControl>
```

Use Base UI's `Radio.Root` for the items rather than our `RadioPrimitive`, which always
renders its own indicator in place of children.

- Exports: `SegmentedControl`, `SegmentedControlItem`, their `*Primitive` forms,
  `segmentedControlVariants`, `segmentedControlItemVariants`,
  `segmentedControlIndicatorVariants`, and the strings shared with `tabs`
  (`SegmentedControlSize`, `segmentedControlItemSizeClassNames`,
  `segmentedControlItemLayoutClassName`, `segmentedControlIndicatorSurfaceClassName`).
  `SegmentedControlOption` is gone, and `SegmentedControlProps` now describes the new root.
- `size="sm" | "default" | "lg"` on the control is inherited by every item.
- Looks: a muted track with a raised pill that slides to the active item, instead of a
  bordered row with a `primary` fill. The control is `w-fit` rather than full width; add
  `className="w-full"` to it and `className="grow"` to the items for the old layout.
- `disabled` is no longer a prop of the control; disable the rendered group or item.

`tabs` is unchanged: it takes the same four strings from the component file, as upstream,
and the internal `src/lib/segmented-control.ts` that held them is removed.
