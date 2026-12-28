// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-308
// source=packages/ui-atoms/src/components/card/index.tsx
// component=Card
import figma from "figma";

const instance = figma.selectedInstance;
const title = instance.getString("Title");
const description = instance.getString("Description");
const showDescription = instance.getBoolean("Show description");
const showAction = instance.getBoolean("Show action");
const showFooter = instance.getBoolean("Show footer");

export default {
  example: figma.code`<Card>
  <CardHeader>
    <CardTitle>${title}</CardTitle>
    ${showDescription ? figma.code`<CardDescription>${description}</CardDescription>` : ""}
    ${showAction ? figma.code`<CardAction />` : ""}
  </CardHeader>
  <CardPanel />
  ${showFooter ? figma.code`<CardFooter />` : ""}
</Card>`,
  imports: [
    'import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardPanel, CardTitle } from "@tilli.dev/ui-atoms/card"',
  ],
  id: "card",
  metadata: { nestable: true },
};
