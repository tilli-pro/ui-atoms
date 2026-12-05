# OTPField

`OTPField` is the `@tilli.dev/ui-atoms/otp-field` entry: 3 styled parts built on Base UI's `otp-field`.

## What you supply

- The parts, composed as in the example below: `OTPField`, `OTPFieldInput`, `OTPFieldSeparator`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/otp-field`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.

## Props this package adds

`OTPField` (on top of `BaseUIOTPField.Root.Props`):

- `size?: "default" | "lg"` — Structural: mirrored onto `data-size`, which the inputs style against.

## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-otpfield--default)):

```tsx
<Field style={{ gap: "0.5rem" }}>
  <FieldLabel>Verification code</FieldLabel>
  <OTPField length={6}>
    <div style={{ display: "flex", gap: "0.5rem" }}>
      <OTPFieldInput />
      <OTPFieldInput />
      <OTPFieldInput />
    </div>
    <OTPFieldSeparator />
    <div style={{ display: "flex", gap: "0.5rem" }}>
      <OTPFieldInput />
      <OTPFieldInput />
      <OTPFieldInput />
    </div>
  </OTPField>
</Field>
```

The full reference (every story, class set and static markup) is design-system/components/otp-field.md in the repository.
