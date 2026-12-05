# Mark and wordmark

The tilli logo is a lockup: the U mark, then the word "tilli" set in type. Prefer the files in Logos. Build it in markup only when a file will not do (it must take a theme's ink, or sit inline with text), and then build it exactly as below. Source: the tilli color guide recipe, `apps/playground/src/recipes/tilli-color-guide/mark.tsx`.

## The wordmark

- The word is `tilli`, in lowercase.
- Face: Sora, weight 600 (SemiBold), through `--font-header` (the class `font-heading`).
- Letter spacing: `0.025em` (Tailwind's `tracking-wide`).
- Ink on a light ground: `#070a0f` (neutral 950, the dark theme's page colour).
- Ink on a dark ground: `#e1e7ee` (neutral 200, the light theme's border colour).

## The mark

- Two strokes, both always present. The back stroke is cyan `#02b1ff` (`--brand-illustration`), the front stroke is blue `#325ef6` (`--brand`). The front stroke is drawn second, so it overlaps the back one.
- Use the paths from `assets/Logos/icon.svg` unchanged, in a `0 0 88 99` viewBox. Do not redraw them.
- On the brand blue `#325ef6` the mark drops its colours and stands alone, with no wordmark: front stroke white `#ffffff`, back stroke blue 200 `#c1d4fe`.
- Blue and cyan are only 2.1:1 apart, so the fold reads by shape. Never use the two to tell interface states apart.

## The lockup

Mark first, wordmark to its right, centred on the same line. Two sizes:

| Size | Mark height | Wordmark size | Gap |
| --- | --- | --- | --- |
| Large (`h-14`, `text-5xl`, `gap-3`) | 56px | 48px | 12px |
| Medium (`h-8`, `text-2xl`, `gap-2`) | 32px | 24px | 8px |

The mark keeps its own proportions (`width: auto`).

The large lockup on a light ground:

```html
<span style="display:inline-flex;align-items:center;gap:12px">
  <svg aria-hidden="true" fill="none" viewBox="0 0 88 99" style="height:56px;width:auto">
    <path d="M87.1665 0C87.1665 0 87.1665 31.5714 87.1665 49.5816C87.1665 80.3402 53 80.2546 53 80.2546V23.4432L87.1665 0Z" fill="#02b1ff"/>
    <path d="M34.1665 9C34.1665 9 34.1665 49.5551 34.1665 61.3195C34.1665 82.966 53.9583 80.2709 53.9583 80.2709C53.9583 80.2709 53.0626 98.3239 34.1665 98.3239C15.2704 98.3239 0 88.399 0 66.7525C0 50.539 0 32.486 0 32.486L34.1665 9Z" fill="#325ef6"/>
  </svg>
  <span style="font-family:var(--font-header);font-weight:600;font-size:48px;line-height:1;letter-spacing:0.025em;color:#070a0f">tilli</span>
</span>
```

On a dark ground change only the ink, to `#e1e7ee`. The medium lockup:

```html
<span style="display:inline-flex;align-items:center;gap:8px">
  <svg aria-hidden="true" fill="none" viewBox="0 0 88 99" style="height:32px;width:auto">
    <path d="M87.1665 0C87.1665 0 87.1665 31.5714 87.1665 49.5816C87.1665 80.3402 53 80.2546 53 80.2546V23.4432L87.1665 0Z" fill="#02b1ff"/>
    <path d="M34.1665 9C34.1665 9 34.1665 49.5551 34.1665 61.3195C34.1665 82.966 53.9583 80.2709 53.9583 80.2709C53.9583 80.2709 53.0626 98.3239 34.1665 98.3239C15.2704 98.3239 0 88.399 0 66.7525C0 50.539 0 32.486 0 32.486L34.1665 9Z" fill="#325ef6"/>
  </svg>
  <span style="font-family:var(--font-header);font-weight:600;font-size:24px;line-height:1;letter-spacing:0.025em;color:#070a0f">tilli</span>
</span>
```

In React with the package's stylesheet, the wordmark is `<span className="font-heading font-semibold tracking-wide text-5xl">tilli</span>` beside the mark at `h-14 w-auto`.

## The drawn files

`assets/Logos/tilli-wordmark.svg` is the same lockup as one file, 255 by 99: the mark at full height, the word at 85px with the same weight and letter spacing, starting 21px to the right of the mark. It embeds the three Sora letters it needs, so it renders without the font installed. `tilli-wordmark-dark.svg` is the same with the dark-ground ink.
