// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-296
// source=packages/ui-atoms/src/components/input/index.tsx
// component=Input
import figma from "figma";

const instance = figma.selectedInstance;
const text = instance.getString("Text");
const size = instance.getEnum("Size", {
  sm: "sm",
  default: "default",
  lg: "lg",
});
const state = instance.getEnum("State", {
  Default: "default",
  Filled: "filled",
  Focus: "focus",
  Invalid: "invalid",
  Disabled: "disabled",
});

export default {
  example: figma.code`<Input
  size="${size}"
  ${state === "filled" ? figma.code`defaultValue="${text}"` : figma.code`placeholder="${text}"`}
  ${state === "invalid" ? "aria-invalid" : ""}
  ${state === "disabled" ? "disabled" : ""}
/>`,
  imports: ['import { Input } from "@tilli.dev/ui-atoms/input"'],
  id: "input",
  metadata: { nestable: true },
};
