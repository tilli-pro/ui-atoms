---
"@tilli.dev/ui-atoms": patch
---

**`toast`: an updated toast now replays coss's animation.** Adding a toast with an `id` that is already on screen, or calling `toastManager.update`, used to flash a green (or red, for `type: "error"`) outline around it for half a second. That outline was our own stand-in. It is replaced with the keyframes coss ships: a short scale pulse (0.32s), and a horizontal shake for errors (0.28s). An error keeps its red outline as well, alongside the shake; the green one is gone. Nothing changes in the component's API, and `prefers-reduced-motion` still turns the animation off.
