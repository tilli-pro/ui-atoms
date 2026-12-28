// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=245-6
// source=packages/ui-atoms/src/components/frame/index.tsx
// component=FramePanel
import figma from "figma";

const instance = figma.selectedInstance;
const content = instance.getSlot("Content");

export default {
  example: figma.code`<FramePanel>${content}</FramePanel>`,
  imports: ['import { FramePanel } from "@tilli.dev/ui-atoms/frame"'],
  id: "frame-panel-shell",
  metadata: { nestable: true },
};
