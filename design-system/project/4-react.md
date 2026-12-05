# React in a single page

Two routes, both seen working:

**This system's bundle.** Load the React 19 runtime, then the bundle, then mount with `React.createElement`:

```html
<link rel="stylesheet" href="components/bundle.css">
<script src="components/lib/react.js"></script>
<script src="components/lib/react-dom.js"></script>
<script src="components/bundle.js"></script>
<script>
  const { Button, Dialog, DialogTrigger, DialogPopup, DialogHeader, DialogTitle, DialogDescription } = window.UiAtoms;
  const h = React.createElement;
  ReactDOM.createRoot(document.getElementById("root")).render(
    h(Dialog, null,
      h(DialogTrigger, { render: h(Button, { variant: "outline" }) }, "Open"),
      h(DialogPopup, null,
        h(DialogHeader, null,
          h(DialogTitle, null, "Dialog Title"),
          h(DialogDescription, null, "This is a dialog description.")))));
</script>
```

React is 19.3.1 built from the installed packages (React 19 ships no UMD build).

**The published package from esm.sh**, pinned, with one copy of React and Base UI (observed working with `@tilli.dev/ui-atoms@1.2.1`):

```html
<script type="importmap">
{
  "imports": {
    "react": "https://esm.sh/react@19.3.1",
    "react/jsx-runtime": "https://esm.sh/react@19.3.1/jsx-runtime",
    "react-dom": "https://esm.sh/react-dom@19.3.1?deps=react@19.3.1",
    "react-dom/client": "https://esm.sh/react-dom@19.3.1/client?deps=react@19.3.1",
    "@tilli.dev/ui-atoms/button": "https://esm.sh/@tilli.dev/ui-atoms@1.2.1/button?deps=react@19.3.1,react-dom@19.3.1,@base-ui/react@1.9.0",
    "@tilli.dev/ui-atoms/dialog": "https://esm.sh/@tilli.dev/ui-atoms@1.2.1/dialog?deps=react@19.3.1,react-dom@19.3.1,@base-ui/react@1.9.0"
  }
}
</script>
<script type="module">
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { Button } from "@tilli.dev/ui-atoms/button";
  createRoot(document.getElementById("root")).render(h(Button, null, "Hello"));
</script>
```

The published 1.2.1 predates this system in places: its `segmented-control` is the older API, not the `SegmentedControl` + `SegmentedControlItem` with `render` documented here. The package's stylesheet needs Tailwind; pair the esm.sh route with the standalone `css/tilli.css`.
