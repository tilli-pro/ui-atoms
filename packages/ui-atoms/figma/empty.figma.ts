// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-422
// source=packages/ui-atoms/src/components/empty/index.tsx
// component=Empty
import figma from "figma";

const instance = figma.selectedInstance;
const title = instance.getString("Title");
const description = instance.getString("Description");
const showMedia = instance.getBoolean("Show media");
const showActions = instance.getBoolean("Show actions");
const icon = showMedia ? instance.getInstanceSwap("Icon") : null;
let iconCode;
if (icon && icon.type === "INSTANCE") iconCode = icon.executeTemplate().example;

export default {
  example: figma.code`<Empty>
  <EmptyHeader>
    ${showMedia ? figma.code`<EmptyMedia variant="icon">${iconCode ? iconCode : ""}</EmptyMedia>` : ""}
    <EmptyTitle>${title}</EmptyTitle>
    <EmptyDescription>${description}</EmptyDescription>
  </EmptyHeader>
  ${showActions ? figma.code`<EmptyContent />` : ""}
</Empty>`,
  imports: [
    'import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@tilli.dev/ui-atoms/empty"',
  ],
  id: "empty",
  metadata: { nestable: true },
};
