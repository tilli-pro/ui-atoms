// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=7-13
// source=packages/ui-atoms/src/components/textarea/index.tsx
// component=Textarea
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
  example: figma.code`<Textarea
  size="${size}"
  ${state === "filled" ? figma.code`defaultValue="${text}"` : figma.code`placeholder="${text}"`}
  ${state === "invalid" ? "aria-invalid" : ""}
  ${state === "disabled" ? "disabled" : ""}
/>`,
  imports: ['import { Textarea } from "@tilli.dev/ui-atoms/textarea"'],
  id: "textarea",
  metadata: { nestable: true },
};
