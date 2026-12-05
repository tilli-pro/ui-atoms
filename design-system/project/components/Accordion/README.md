# Accordion

`Accordion` is the `@tilli.dev/ui-atoms/accordion` entry: 4 styled parts built on Base UI's `accordion`.

## What you supply

- The parts, composed as in the example below: `Accordion`, `AccordionItem`, `AccordionPanel`, `AccordionTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/accordion`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`AccordionTrigger` (on top of `BaseUIAccordion.Trigger.Props`):

- `headingLevel?: AccordionHeadingLevel` — ACC-2. Heading level of the element wrapping the trigger. Base UI renders an `h3` by default; set this to keep the document outline free of skipped levels (e.g. `2` when the accordion sits directly under the page `h1`).

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-accordion--default)):

```tsx
<Accordion style={{ width: "400px" }}>
  <AccordionItem value="item-1">
    <AccordionTrigger>Section One</AccordionTrigger>
    <AccordionPanel>Content for section one.</AccordionPanel>
  </AccordionItem>
  <AccordionItem value="item-2">
    <AccordionTrigger>Section Two</AccordionTrigger>
    <AccordionPanel>Content for section two.</AccordionPanel>
  </AccordionItem>
  <AccordionItem value="item-3">
    <AccordionTrigger>Section Three</AccordionTrigger>
    <AccordionPanel>Content for section three.</AccordionPanel>
  </AccordionItem>
</Accordion>
```

The full reference (every story, class set and static markup) is design-system/components/accordion.md in the repository.
