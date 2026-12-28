// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-264
// source=packages/ui-atoms/src/components/badge/index.tsx
// component=Badge
import figma from "figma";

const instance = figma.selectedInstance;
const label = instance.getString("Label");
const variant = instance.getEnum("Variant", {
  default: "default",
  destructive: "destructive",
  error: "error",
  info: "info",
  outline: "outline",
  secondary: "secondary",
  success: "success",
  warning: "warning",
});
const size = instance.getEnum("Size", {
  sm: "sm",
  default: "default",
  lg: "lg",
});

export default {
  example: figma.code`<Badge variant="${variant}" size="${size}">${label}</Badge>`,
  imports: ['import { Badge } from "@tilli.dev/ui-atoms/badge"'],
  id: "badge",
  metadata: { nestable: true },
};
