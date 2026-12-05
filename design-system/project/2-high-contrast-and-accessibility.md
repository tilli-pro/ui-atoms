# High contrast and accessibility

Every story is checked with axe in CI, and any violation fails the build. There are no
per-story rule disables.

Open the **Accessibility** panel under any story to see the checks it passes. The component
fixes made to reach that state, with the rule each one answers, are recorded in
`apps/storybook/A11Y.md` in the [repository](https://github.com/tilli-pro/ui-atoms).

## What high contrast changes

`data-contrast="high"` overrides three tokens per theme and mode. This system's previews honour it under every `data-theme` id.

| Theme | Mode | Token | Normal | High |
|---|---|---|---|---|
| tilli | light | `--muted-foreground` | `oklch(0.53 0.018 258)` | `oklch(0.145 0.012 258)` |
| tilli | light | `--border` | `oklch(0.925 0.012 258)` | `oklch(0.53 0.018 258)` |
| tilli | light | `--input` | `oklch(0.925 0.012 258)` | `oklch(0.53 0.018 258)` |
| tilli | dark | `--muted-foreground` | `oklch(0.72 0.016 258)` | `oklch(0.965 0.007 258)` |
| tilli | dark | `--border` | `oklch(0.26 0.016 258)` | `oklch(0.72 0.016 258)` |
| tilli | dark | `--input` | `oklch(0.26 0.016 258)` | `oklch(0.72 0.016 258)` |
| neutral | light | `--muted-foreground` | `oklch(0.5 0 0)` | `oklch(0.145 0 0)` |
| neutral | light | `--border` | `oklch(0.922 0 0)` | `oklch(0.5 0 0)` |
| neutral | light | `--input` | `oklch(0.922 0 0)` | `oklch(0.5 0 0)` |
| neutral | dark | `--muted-foreground` | `oklch(0.708 0 0)` | `oklch(0.985 0 0)` |
| neutral | dark | `--border` | `oklch(0.269 0 0)` | `oklch(0.708 0 0)` |
| neutral | dark | `--input` | `oklch(0.269 0 0)` | `oklch(0.708 0 0)` |
| nudge | light | `--muted-foreground` | `oklch(0.52 0.04 262)` | `oklch(0.21 0.04 262)` |
| nudge | light | `--border` | `oklch(0.93 0.012 262)` | `oklch(0.52 0.04 262)` |
| nudge | light | `--input` | `oklch(0.93 0.012 262)` | `oklch(0.52 0.04 262)` |
| nudge | dark | `--muted-foreground` | `oklch(0.744 0.025 262)` | `oklch(0.941 0.01 262)` |
| nudge | dark | `--border` | `oklch(0.316 0.038 262)` | `oklch(0.744 0.025 262)` |
| nudge | dark | `--input` | `oklch(0.316 0.038 262)` | `oklch(0.744 0.025 262)` |
| beacon | light | `--muted-foreground` | `oklch(0.53 0.018 258)` | `oklch(0.145 0.012 258)` |
| beacon | light | `--border` | `oklch(0.925 0.012 258)` | `oklch(0.53 0.018 258)` |
| beacon | light | `--input` | `oklch(0.925 0.012 258)` | `oklch(0.53 0.018 258)` |
| beacon | dark | `--muted-foreground` | `oklch(0.72 0.016 258)` | `oklch(0.965 0.007 258)` |
| beacon | dark | `--border` | `oklch(0.26 0.016 258)` | `oklch(0.72 0.016 258)` |
| beacon | dark | `--input` | `oklch(0.26 0.016 258)` | `oklch(0.72 0.016 258)` |

## Text contrast, measured

The lowest ratio of each text token on the surfaces the themes test holds it to, per theme id (normal contrast):

| Text | tilli-light | tilli-dark | neutral-light | neutral-dark | nudge-light | nudge-dark | beacon-light | beacon-dark |
|---|---|---|---|---|---|---|---|---|
| `foreground` | 18.96 | 17.89 | 19.79 | 18.96 | 17.00 | 15.24 | 18.96 | 17.89 |
| `card-foreground` | 19.79 | 16.69 | 19.79 | 18.96 | 17.75 | 13.74 | 19.79 | 16.69 |
| `popover-foreground` | 19.79 | 16.69 | 19.79 | 18.96 | 17.75 | 13.74 | 19.79 | 16.69 |
| `muted-foreground` | 4.77 | 6.27 | 5.50 | 5.83 | 5.00 | 5.67 | 4.77 | 6.27 |
| `primary-foreground` | 17.69 | 16.69 | 17.16 | 17.16 | 17.54 | 16.60 | 17.69 | 16.69 |
| `secondary-foreground` | 16.69 | 14.04 | 16.42 | 14.48 | 16.60 | 10.85 | 16.69 | 14.04 |
| `accent-foreground` | 16.69 | 14.04 | 16.42 | 14.48 | 16.60 | 10.85 | 16.69 | 14.04 |
| `sidebar-foreground` | 17.89 | 16.69 | 18.96 | 17.16 | 16.08 | 13.74 | 17.89 | 16.69 |
| `sidebar-primary-foreground` | 17.69 | 16.69 | 17.16 | 6.54 | 17.54 | 16.60 | 17.69 | 16.69 |
| `sidebar-accent-foreground` | 14.80 | 14.04 | 16.42 | 14.48 | 14.91 | 10.85 | 14.80 | 14.04 |
| `brand-foreground` | 4.95 | 6.26 | 5.16 | 6.71 | 5.75 | 5.65 | 4.95 | 6.26 |
| `info-foreground` | 7.01 | 9.48 | 6.82 | 7.58 | 5.75 | 8.21 | 7.01 | 9.48 |
| `destructive-foreground` | 6.40 | 6.38 | 6.68 | 5.18 | 6.39 | 5.64 | 6.40 | 6.38 |
| `success-foreground` | 5.25 | 9.38 | 5.48 | 10.06 | 5.25 | 8.30 | 5.25 | 9.38 |
| `warning-foreground` | 4.82 | 10.73 | 5.04 | 11.50 | 4.82 | 9.49 | 4.82 | 10.73 |

Bold is below 4.5:1: the source's own value, reported rather than re-tinted.

