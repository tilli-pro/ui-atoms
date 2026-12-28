// url=https://www.figma.com/design/uUbjANctdxc8NGFHGmQtjI/ui-atoms-Beacon-design-system?node-id=4-575
// source=packages/ui-atoms/src/components/table/index.tsx
// component=TableCell
import figma from "figma";

const instance = figma.selectedInstance;
const text = instance.getString("Text");
const type = instance.getEnum("Type", { Header: "header", Body: "body" });

export default {
  example: figma.code`${type === "header" ? figma.code`<TableHead>${text}</TableHead>` : figma.code`<TableCell>${text}</TableCell>`}`,
  imports: ['import { TableCell, TableHead } from "@tilli.dev/ui-atoms/table"'],
  id: "table-cell",
  metadata: { nestable: true },
};
