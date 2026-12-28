// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-307
// source=packages/ui-atoms/src/components/field/index.tsx
// component=Field
import figma from "figma";

const instance = figma.selectedInstance;
const label = instance.getString("Label");
const message = instance.getString("Message");
const showMessage = instance.getBoolean("Show message");
const state = instance.getEnum("State", { Default: "default", Error: "error" });
const control = instance.findInstance("Input");
let controlCode;
if (control && control.type === "INSTANCE")
  controlCode = control.executeTemplate().example;

export default {
  example: figma.code`<Field ${state === "error" ? "invalid" : ""}>
  <FieldLabel>${label}</FieldLabel>
  ${controlCode ? controlCode : ""}
  ${showMessage ? (state === "error" ? figma.code`<FieldError>${message}</FieldError>` : figma.code`<FieldDescription>${message}</FieldDescription>`) : ""}
</Field>`,
  imports: [
    'import { Field, FieldDescription, FieldError, FieldLabel } from "@tilli.dev/ui-atoms/field"',
  ],
  id: "field",
  metadata: { nestable: true },
};
