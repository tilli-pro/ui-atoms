// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-4
// source=packages/ui-atoms/src/components/frame/index.tsx
// component=Frame
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<Frame>${content}</Frame>`,
  imports: ['import { Frame } from "@tilli.dev/ui-atoms/frame"'],
  id: "frame-shell",
  metadata: { nestable: true },
};
