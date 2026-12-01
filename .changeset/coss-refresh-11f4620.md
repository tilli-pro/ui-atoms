---
"@tilli.dev/ui-atoms": patch
---

The coss base moves from `b2336c4` (2026-11-17) to `11f4620` (2026-11-24), and the five
upstream changes in between are ported:

- `composer`: a trigger query accepts `+`, so `:+1` suggests 👍. After a trailing space the
  suggestion list stays open only while an item's label continues past what was typed,
  instead of lingering on any match. The query is re-read when the input regains focus,
  and a blur no longer marks the query as dismissed.
- `composer`: the suggestion popup no longer flips to the fallback axis and is capped to
  the available height; the list scrolls inside it at up to 16rem.
- `chat`: the reaction picker's trigger shows `SmilePlusIcon` instead of `HeartIcon`.

No props, exports or dependencies change.
