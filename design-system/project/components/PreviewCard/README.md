# PreviewCard

`PreviewCard` is the `@tilli.dev/ui-atoms/preview-card` entry: 3 styled parts built on Base UI's `preview-card`.

## What you supply

- The parts, composed as in the example below: `PreviewCard`, `PreviewCardPopup`, `PreviewCardTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/preview-card`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`PreviewCardPopup` (on top of `BaseUIPreviewCard.Popup.Props`):

- `align?: BaseUIPreviewCard.Positioner.Props["align"]`
- `anchor?: BaseUIPreviewCard.Positioner.Props["anchor"]`
- `portalProps?: BaseUIPreviewCard.Portal.Props`
- `sideOffset?: BaseUIPreviewCard.Positioner.Props["sideOffset"]`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-previewcard--default)):

```tsx
<PreviewCard>
  <PreviewCardTrigger>Hover me for preview</PreviewCardTrigger>
  <PreviewCardPopup>
    <div style={{ padding: "1rem" }}>
      <p style={{ fontWeight: 600 }}>Preview Title</p>
      <p>Some preview content here.</p>
    </div>
  </PreviewCardPopup>
</PreviewCard>
```

The full reference (every story, class set and static markup) is design-system/components/preview-card.md in the repository.
