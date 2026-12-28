// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-356
// source=packages/ui-atoms/src/components/avatar/index.tsx
// component=Avatar
import figma from "figma";

const instance = figma.selectedInstance;
const initials = instance.getString("Initials");

export default {
  example: figma.code`<Avatar>
  <AvatarFallback>${initials}</AvatarFallback>
</Avatar>`,
  imports: [
    'import { Avatar, AvatarFallback } from "@tilli.dev/ui-atoms/avatar"',
  ],
  id: "avatar",
  metadata: { nestable: true },
};
