import { Toggle as BaseUIToggle } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "cva";
import { cn } from "../../utils.js";

// coss base `.coss-base/toggle.tsx` @b2336c4, with the size ramp collapsed to its
// `sm:` member throughout. Re-ported before `toggle-group`, whose root selectors
// key off this file's `data-slot=toggle`.

const toggleVariants = cva({
  base: "text-foreground hover:bg-accent focus-visible:ring-ring focus-visible:ring-offset-background data-pressed:bg-input/64 data-pressed:text-accent-foreground relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm font-medium whitespace-nowrap transition-shadow outline-none select-none before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-64 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4",
  defaultVariants: { size: "default", variant: "default" },
  variants: {
    size: {
      default: "h-8 min-w-8 px-[calc(--spacing(2)-1px)]",
      lg: "h-9 min-w-9 px-[calc(--spacing(2.5)-1px)]",
      sm: "h-7 min-w-7 px-[calc(--spacing(1.5)-1px)]",
    },
    variant: {
      default: "border-transparent",
      outline:
        "border-input bg-background dark:bg-input/32 dark:data-pressed:bg-input dark:hover:bg-input/64 shadow-xs/5 not-dark:bg-clip-padding not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] dark:not-disabled:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none",
    },
  },
});

export type TogglePrimitiveProps = BaseUIToggle.Props;

function TogglePrimitive(props: TogglePrimitiveProps) {
  return <BaseUIToggle data-slot="toggle" {...props} />;
}

export interface ToggleProps
  extends TogglePrimitiveProps,
    VariantProps<typeof toggleVariants> {}

function Toggle({ className, size, variant, ...props }: ToggleProps) {
  return (
    <TogglePrimitive
      className={cn(toggleVariants({ size, variant }), className)}
      {...props}
    />
  );
}

export { Toggle, TogglePrimitive, toggleVariants };
