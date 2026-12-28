// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-22
// source=packages/ui-atoms/src/components/composer/index.tsx
// component=Composer
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<Composer>${content}</Composer>`,
  imports: ['import { Composer } from "@tilli.dev/ui-atoms/composer"'],
  id: "composer-shell",
  metadata: { nestable: true },
};
