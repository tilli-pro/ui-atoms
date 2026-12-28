// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-421
// source=packages/ui-atoms/src/components/alert/index.tsx
// component=Alert
import figma from "figma";

const instance = figma.selectedInstance;
const title = instance.getString("Title");
const description = instance.getString("Description");
const showDescription = instance.getBoolean("Show description");
const variant = instance.getEnum("Variant", {
  default: "default",
  error: "error",
  info: "info",
  success: "success",
  warning: "warning",
});

export default {
  example: figma.code`<Alert variant="${variant}">
  <AlertTitle>${title}</AlertTitle>
  ${showDescription ? figma.code`<AlertDescription>${description}</AlertDescription>` : ""}
</Alert>`,
  imports: [
    'import { Alert, AlertDescription, AlertTitle } from "@tilli.dev/ui-atoms/alert"',
  ],
  id: "alert",
  metadata: { nestable: true },
};
