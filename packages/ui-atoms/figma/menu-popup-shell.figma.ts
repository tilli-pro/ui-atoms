// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-16
// source=packages/ui-atoms/src/components/menu/index.tsx
// component=MenuPopup
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<MenuPopup>${content}</MenuPopup>`,
  imports: ['import { MenuPopup } from "@tilli.dev/ui-atoms/menu"'],
  id: "menu-popup-shell",
  metadata: { nestable: true },
};
