// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-375
// source=packages/ui-atoms/src/components/tooltip/index.tsx
// component=Tooltip
import figma from "figma";

const instance = figma.selectedInstance;
const text = instance.getString("Text");

export default {
  example: figma.code`<Tooltip>
  <TooltipTrigger />
  <TooltipPopup>${text}</TooltipPopup>
</Tooltip>`,
  imports: [
    'import { Tooltip, TooltipPopup, TooltipTrigger } from "@tilli.dev/ui-atoms/tooltip"',
  ],
  id: "tooltip",
  metadata: { nestable: true },
};
