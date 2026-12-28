// Refreshes snapshot.json. Inside the Figma file (Figma MCP `use_figma`, or a scratch plugin), paste this
// function without `export` and end with `return await exportSnapshot(figma);`. It returns the JSON to save over packages/ui-atoms/figma/snapshot.json; set figmaVersion and
// takenAt by hand to the version saved after the sync. Variant options are kept only for props
// whose names match a cva prop (Variant, Size, Orientation, Side, Status); State-style variants
// are Figma-only.
export async function exportSnapshot(figma) {
  const hex = (c) =>
    `#${[c.r, c.g, c.b]
      .map((x) =>
        Math.round(x * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}${
      c.a !== undefined && c.a < 1
        ? Math.round(c.a * 255)
            .toString(16)
            .padStart(2, "0")
        : ""
    }`;
  const KEEP = new Set(["Variant", "Size", "Orientation", "Side", "Status"]);
  const NOT_COMPONENT_PAGES =
    /^(Cover|Foundations|---|Icons|Enterprise|Network|Engage|Sales|Finance|Operations|Support|Settings|Presentation)/;
  const variables = {};
  for (const col of await figma.variables.getLocalVariableCollectionsAsync()) {
    if (col.name === "Spacing") continue;
    variables[col.name] = {};
    for (const id of col.variableIds) {
      const v = await figma.variables.getVariableByIdAsync(id);
      const row = {};
      for (const m of col.modes) {
        let val = v.valuesByMode[m.modeId];
        if (val && val.type === "VARIABLE_ALIAS") {
          const a = await figma.variables.getVariableByIdAsync(val.id);
          val = a.valuesByMode[Object.keys(a.valuesByMode)[0]];
        }
        row[m.name] = typeof val === "object" && "r" in val ? hex(val) : val;
      }
      variables[col.name][v.name] = row;
    }
  }
  const components = {};
  const pages = [];
  for (const p of figma.root.children) {
    if (NOT_COMPONENT_PAGES.test(p.name)) continue;
    await p.loadAsync();
    pages.push(p.name);
    for (const n of p.children) {
      if (n.type !== "COMPONENT_SET" && n.type !== "COMPONENT") continue;
      const props = {};
      for (const [k, d] of Object.entries(n.componentPropertyDefinitions)) {
        if (d.type === "VARIANT" && KEEP.has(k)) props[k] = d.variantOptions;
      }
      components[n.name] = { page: p.name, props };
    }
  }
  return JSON.stringify({
    file: figma.fileKey,
    takenAt: "",
    figmaVersion: "",
    variables,
    components,
    pages: pages.sort(),
  });
}
