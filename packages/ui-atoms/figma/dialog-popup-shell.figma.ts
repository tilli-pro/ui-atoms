// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-8
// source=packages/ui-atoms/src/components/dialog/index.tsx
// component=DialogPopup
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<DialogPopup>${content}</DialogPopup>`,
  imports: ['import { DialogPopup } from "@tilli.dev/ui-atoms/dialog"'],
  id: "dialog-popup-shell",
  metadata: { nestable: true },
};
