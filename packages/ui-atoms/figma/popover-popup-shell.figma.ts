// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-14
// source=packages/ui-atoms/src/components/popover/index.tsx
// component=PopoverPopup
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<PopoverPopup>${content}</PopoverPopup>`,
  imports: ['import { PopoverPopup } from "@tilli.dev/ui-atoms/popover"'],
  id: "popover-popup-shell",
  metadata: { nestable: true },
};
