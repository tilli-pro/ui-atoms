// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-349
// source=packages/ui-atoms/src/components/spinner/index.tsx
// component=Spinner
import figma from "figma";

const instance = figma.selectedInstance;

export default {
  example: figma.code`<Spinner />`,
  imports: ['import { Spinner } from "@tilli.dev/ui-atoms/spinner"'],
  id: "spinner",
  metadata: { nestable: true },
};
