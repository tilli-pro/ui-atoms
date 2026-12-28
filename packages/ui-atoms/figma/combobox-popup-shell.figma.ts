// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-20
// source=packages/ui-atoms/src/components/combobox/index.tsx
// component=ComboboxPopup
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<ComboboxPopup>${content}</ComboboxPopup>`,
  imports: ['import { ComboboxPopup } from "@tilli.dev/ui-atoms/combobox"'],
  id: "combobox-popup-shell",
  metadata: { nestable: true },
};
