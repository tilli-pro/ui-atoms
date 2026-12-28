// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-12
// source=packages/ui-atoms/src/components/sheet/index.tsx
// component=SheetPopup
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<SheetPopup>${content}</SheetPopup>`,
  imports: ['import { SheetPopup } from "@tilli.dev/ui-atoms/sheet"'],
  id: "sheet-popup-shell",
  metadata: { nestable: true },
};
