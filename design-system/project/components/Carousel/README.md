# Carousel

`Carousel` is the `@tilli.dev/ui-atoms/carousel` entry: 5 styled parts built on `embla-carousel-react`.

## What you supply

- The parts, composed as in the example below: `Carousel`, `CarouselContent`, `CarouselItem`, `CarouselNext`, `CarouselPrevious`. Each is on `window.UiAtoms` under the same name; in an app, import them from `@tilli.dev/ui-atoms/carousel`.
- Every part also comes unstyled (`<Part>Primitive`, behaviour and `data-slot` only) and as its class set (`<part>Variants`), where the package exports one.
- In an app, the optional peer `embla-carousel-react`; the bundle already includes it.
## Example

The `Default` story ([Storybook](https://tilli-pro.github.io/ui-atoms/storybook/?path=/story/components-carousel--default)):

```tsx
<div style={{ width: "300px" }}>
  <Carousel>
    <CarouselContent>
      {[1, 2, 3, 4, 5].map((i) => (
        <CarouselItem key={i}>
          <div
            style={{
              padding: "1rem",
              background: "var(--secondary)",
              borderRadius: "0.5rem",
              textAlign: "center",
            }}
          >
            Slide {i}
          </div>
        </CarouselItem>
      ))}
    </CarouselContent>
    <CarouselPrevious />
    <CarouselNext />
  </Carousel>
</div>
```

The full reference (every story, class set and static markup) is design-system/components/carousel.md in the repository.
