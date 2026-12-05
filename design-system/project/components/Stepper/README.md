# Stepper

`Stepper` is the `@tilli.dev/ui-atoms/stepper` entry: 7 styled parts.

## What you supply

- The parts, composed as in the example below: `Stepper`, `StepperDescription`, `StepperIndicator`, `StepperItem`, `StepperSeparator`, `StepperTitle`, `StepperTrigger`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/stepper`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`Stepper` (on top of `React.HTMLAttributes<HTMLDivElement>`):

- `defaultValue?: number`
- `value?: number`
- `onValueChange?: (value: number) => void`
- `orientation?: "horizontal" | "vertical"`

`StepperIndicator` (on top of `React.HTMLAttributes<HTMLDivElement>`):

- `asChild?: boolean`

`StepperItem` (on top of `React.HTMLAttributes<HTMLDivElement>`):

- `step: number`
- `completed?: boolean`
- `disabled?: boolean`
- `loading?: boolean`

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-stepper--default)):

```tsx
<Stepper defaultValue={2} style={{ width: "500px" }}>
  <StepperItem step={1}>
    <StepperTrigger>
      <StepperIndicator />
      <div>
        <StepperTitle>Step 1</StepperTitle>
        <StepperDescription>Account info</StepperDescription>
      </div>
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
  <StepperItem step={2}>
    <StepperTrigger>
      <StepperIndicator />
      <div>
        <StepperTitle>Step 2</StepperTitle>
        <StepperDescription>Verification</StepperDescription>
      </div>
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
  <StepperItem step={3}>
    <StepperTrigger>
      <StepperIndicator />
      <div>
        <StepperTitle>Step 3</StepperTitle>
        <StepperDescription>Complete</StepperDescription>
      </div>
    </StepperTrigger>
  </StepperItem>
</Stepper>
```

The full reference (every story, class set and static markup) is design-system/components/stepper.md in the repository.
