// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-365
// source=packages/ui-atoms/src/components/switch/index.tsx
// component=Switch
import figma from "figma";

const instance = figma.selectedInstance;
const checked = instance.getEnum("Checked", { true: true, false: false });
const disabled = instance.getEnum("Disabled", { true: true, false: false });

export default {
  example: figma.code`<Switch ${checked ? "defaultChecked" : ""} ${disabled ? "disabled" : ""} />`,
  imports: ['import { Switch } from "@tilli.dev/ui-atoms/switch"'],
  id: "switch",
  metadata: { nestable: true },
};
