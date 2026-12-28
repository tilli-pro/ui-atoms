// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-535
// source=packages/ui-atoms/src/components/menu/index.tsx
// component=MenuItem
import figma from "figma";

const instance = figma.selectedInstance;
const label = instance.getString("Label");
const showShortcut = instance.getBoolean("Show shortcut");
const shortcut = instance.getString("Shortcut");
const icon = instance.getBoolean("Show icon")
  ? instance.getInstanceSwap("Icon")
  : null;
let iconCode;
if (icon && icon.type === "INSTANCE") iconCode = icon.executeTemplate().example;
const state = instance.getEnum("State", {
  Default: "default",
  Highlighted: "highlighted",
  Destructive: "destructive",
  Disabled: "disabled",
});

export default {
  example: figma.code`<MenuItem ${state === "destructive" ? 'variant="destructive"' : ""} ${state === "disabled" ? "disabled" : ""}>
  ${iconCode ? iconCode : ""}${label}
  ${showShortcut ? figma.code`<MenuShortcut>${shortcut}</MenuShortcut>` : ""}
</MenuItem>`,
  imports: [
    'import { MenuItem, MenuShortcut } from "@tilli.dev/ui-atoms/menu"',
  ],
  id: "menu-item",
  metadata: { nestable: true },
};
