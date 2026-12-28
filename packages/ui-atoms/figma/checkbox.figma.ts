// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-374
// source=packages/ui-atoms/src/components/checkbox/index.tsx
// component=Checkbox
import figma from "figma";

const instance = figma.selectedInstance;
const state = instance.getEnum("State", {
  Unchecked: "unchecked",
  Checked: "checked",
  Indeterminate: "indeterminate",
  Invalid: "invalid",
  Disabled: "disabled",
});

export default {
  example: figma.code`<Checkbox
  ${state === "checked" ? "defaultChecked" : ""}
  ${state === "indeterminate" ? "indeterminate" : ""}
  ${state === "invalid" ? "aria-invalid" : ""}
  ${state === "disabled" ? "disabled" : ""}
/>`,
  imports: ['import { Checkbox } from "@tilli.dev/ui-atoms/checkbox"'],
  id: "checkbox",
  metadata: { nestable: true },
};
