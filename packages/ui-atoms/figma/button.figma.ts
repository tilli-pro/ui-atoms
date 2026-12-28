// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-215
// source=packages/ui-atoms/src/components/button/index.tsx
// component=Button
import figma from "figma";

const instance = figma.selectedInstance;
const label = instance.getString("Label");
const variant = instance.getEnum("Variant", {
  default: "default",
  brand: "brand",
  destructive: "destructive",
  "destructive-outline": "destructive-outline",
  outline: "outline",
  secondary: "secondary",
  ghost: "ghost",
  link: "link",
});
const size = instance.getEnum("Size", {
  xs: "xs",
  sm: "sm",
  default: "default",
  lg: "lg",
  xl: "xl",
});
const leading = instance.getBoolean("Leading icon")
  ? instance.getInstanceSwap("Leading icon swap")
  : null;
const trailing = instance.getBoolean("Trailing icon")
  ? instance.getInstanceSwap("Trailing icon swap")
  : null;
let leadingCode;
if (leading && leading.type === "INSTANCE")
  leadingCode = leading.executeTemplate().example;
let trailingCode;
if (trailing && trailing.type === "INSTANCE")
  trailingCode = trailing.executeTemplate().example;

export default {
  example: figma.code`<Button variant="${variant}" size="${size}">
  ${leadingCode ? leadingCode : ""}${label}${trailingCode ? trailingCode : ""}
</Button>`,
  imports: ['import { Button } from "@tilli.dev/ui-atoms/button"'],
  id: "button",
  metadata: { nestable: true },
};
