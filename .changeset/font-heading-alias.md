---
"@tilli.dev/ui-atoms": patch
---

**Titles now use the header font.** The title parts of `card`, `dialog`, `alert-dialog`, `sheet`, `drawer` and `empty` carry the class `font-heading`, but the theme only defined `font-header`, so the class produced no CSS and a title was set in `--font-header` only when it happened to render as an `h1`–`h3`. `font-heading` is now an alias of `font-header`. `CardTitle` and `EmptyTitle` change from the body font to the header font where the two differ.
