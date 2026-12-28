// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-10
// source=packages/ui-atoms/src/components/alert-dialog/index.tsx
// component=AlertDialogPopup
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<AlertDialogPopup>${content}</AlertDialogPopup>`,
  imports: [
    'import { AlertDialogPopup } from "@tilli.dev/ui-atoms/alert-dialog"',
  ],
  id: "alert-dialog-popup-shell",
  metadata: { nestable: true },
};
