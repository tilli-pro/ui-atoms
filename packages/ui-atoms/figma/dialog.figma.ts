// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-613
// source=packages/ui-atoms/src/components/dialog/index.tsx
// component=Dialog
import figma from "figma";

const instance = figma.selectedInstance;
const title = instance.getString("Title");
const description = instance.getString("Description");
const showDescription = instance.getBoolean("Show description");
const showFooter = instance.getBoolean("Show footer");

export default {
  example: figma.code`<Dialog>
  <DialogPopup>
    <DialogHeader>
      <DialogTitle>${title}</DialogTitle>
      ${showDescription ? figma.code`<DialogDescription>${description}</DialogDescription>` : ""}
    </DialogHeader>
    <DialogPanel />
    ${showFooter ? figma.code`<DialogFooter />` : ""}
  </DialogPopup>
</Dialog>`,
  imports: [
    'import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@tilli.dev/ui-atoms/dialog"',
  ],
  id: "dialog",
  metadata: { nestable: true },
};
