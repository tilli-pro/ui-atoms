// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-18
// source=packages/ui-atoms/src/components/select/index.tsx
// component=SelectPopup
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<SelectPopup>${content}</SelectPopup>`,
  imports: ['import { SelectPopup } from "@tilli.dev/ui-atoms/select"'],
  id: "select-popup-shell",
  metadata: { nestable: true },
};
