// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-2
// source=packages/ui-atoms/src/components/card/index.tsx
// component=Card
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<Card>${content}</Card>`,
  imports: ['import { Card } from "@tilli.dev/ui-atoms/card"'],
  id: "card-shell",
  metadata: { nestable: true },
};
