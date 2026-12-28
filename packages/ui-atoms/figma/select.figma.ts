// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-450
// source=packages/ui-atoms/src/components/select/index.tsx
// component=Select
import figma from "figma";

const instance = figma.selectedInstance;
const value = instance.getString("Value");
const size = instance.getEnum("Size", {
  sm: "sm",
  default: "default",
  lg: "lg",
});
const state = instance.getEnum("State", {
  Placeholder: "placeholder",
  Filled: "filled",
  Focus: "focus",
  Invalid: "invalid",
  Disabled: "disabled",
});

export default {
  example: figma.code`<Select ${state === "disabled" ? "disabled" : ""}>
  <SelectTrigger size="${size}" ${state === "invalid" ? "aria-invalid" : ""}>
    <SelectValue placeholder="${value}" />
  </SelectTrigger>
  <SelectPopup>
    <SelectItem value="option">Option</SelectItem>
  </SelectPopup>
</Select>`,
  imports: [
    'import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@tilli.dev/ui-atoms/select"',
  ],
  id: "select",
  metadata: { nestable: true },
};
