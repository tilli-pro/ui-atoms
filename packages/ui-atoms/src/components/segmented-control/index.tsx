"use client";

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "cva";
import { cn } from "../../utils.js";

// coss base `.coss-base/segmented-control.tsx` @11f4620, split into the house
// styled / primitive / variants triple. It is a styling shell with a sliding
// indicator and no state of its own: the element passed to `render` (radio
// group, toggle group, `<nav>` and links) supplies the semantics and the
// state, and the indicator follows whichever item carries `data-checked`,
// `aria-current="page"` or `data-pressed`. The measuring code is the base's,
// unchanged.
//
// Three changes from the base, all of which `tabs` already carried through the
// strings it shares with this file (TAB-2):
//
//  1. **The size-ramp hold-back** (`__tests__/size-ramp-holdback.test.ts`).
//     `tabs` pastes this file's size records and layout string onto every
//     `TabsTab` and is one of the fourteen components the hold-back names, so
//     every responsive pair is collapsed to its `sm:` member here: `h-8.5 …
//     sm:h-7.5` → `h-7.5`, `h-9.5 … sm:h-8.5` → `h-8.5`, `h-7.5 … sm:h-6.5` →
//     `h-6.5`, `size-4.5 … sm:size-4` → `size-4`, and the item's own
//     `text-base … sm:text-sm` → `text-sm` so an item is not taller-typed than
//     its collapsed height. Restoring the ramp means copying the strings back
//     from the `.coss-base/` bytes.
//  2. `dark:bg-input` is dropped from the indicator and from the active item's
//     pre-hydration pill. coss's dark `--input` (8% white) is lighter than its
//     `--muted` (4% white), so the pill reads as raised; in our token sheet the
//     two are the same colour and the pill would vanish into the track.
//     `bg-background` keeps it visible in both themes.
//  3. a11y: the base's `/72` opacity on the inactive item's text drops contrast
//     against `bg-muted` to 2.67:1, under 4.5:1 AA. Full-strength
//     `text-muted-foreground`, as in `tabs`.

export type SegmentedControlSize = "default" | "lg" | "sm";

export const segmentedControlItemSizeClassNames: Record<
  SegmentedControlSize,
  string
> = {
  default: "h-7.5 px-[calc(--spacing(2.5)-1px)]",
  lg: "h-8.5 px-[calc(--spacing(3)-1px)]",
  sm: "h-6.5 px-[calc(--spacing(2)-1px)]",
};

export const segmentedControlItemLayoutClassName =
  "gap-1.5 [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0";

export const segmentedControlIndicatorSurfaceClassName =
  "rounded-md bg-background shadow-sm/5";

const segmentedControlVariants = cva({
  base: "bg-muted relative z-0 flex w-fit items-center justify-center gap-0.5 rounded-lg p-0.5",
});

const segmentedControlItemVariants = cva({
  base: [
    "text-muted-foreground hover:text-muted-foreground focus-visible:outline-ring relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-sm font-medium whitespace-nowrap outline-2 outline-transparent transition-[color,outline-color] select-none hover:bg-transparent disabled:pointer-events-none disabled:opacity-64 data-disabled:pointer-events-none data-disabled:opacity-64",
    "data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm/5",
    "aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm/5",
    "data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm/5",
    // Once the indicator has measured the active item it paints the pill, and
    // the item's own static one (above, for the frame before hydration) yields.
    "[:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:bg-transparent! [:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:shadow-none!",
    segmentedControlItemLayoutClassName,
  ],
  defaultVariants: { size: "default" },
  variants: { size: segmentedControlItemSizeClassNames },
});

const segmentedControlIndicatorVariants = cva({
  base: [
    "pointer-events-none absolute top-0 left-0 -z-1 h-(--active-item-height) w-(--active-item-width) translate-x-(--active-item-left) translate-y-(--active-item-top) transition-[width,height,translate] duration-200 ease-in-out motion-reduce:transition-none",
    segmentedControlIndicatorSurfaceClassName,
  ],
});

/** The control's `size`, read by every `SegmentedControlItem` below it. */
const SegmentedControlContext =
  React.createContext<SegmentedControlSize>("default");

export interface SegmentedControlPrimitiveProps
  extends useRender.ComponentProps<"div"> {
  /** Structural: mirrored onto `data-size` and shared with every item. */
  size?: SegmentedControlSize;
}

interface SegmentedControlPrimitiveInternalProps
  extends SegmentedControlPrimitiveProps {
  /** Internal channel for the indicator's class set — deliberately not part of
   *  `SegmentedControlPrimitiveProps`, so the primitive stays classless. */
  indicatorClassName?: string;
}

function SegmentedControlPrimitive({
  children,
  indicatorClassName,
  render,
  size = "default",
  ...props
}: SegmentedControlPrimitiveInternalProps) {
  const defaultProps = {
    children: (
      <>
        {children}
        <SegmentedControlIndicator className={indicatorClassName} />
      </>
    ),
    "data-size": size,
    "data-slot": "segmented-control",
  };

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  });

  return (
    <SegmentedControlContext.Provider value={size}>
      {element}
    </SegmentedControlContext.Provider>
  );
}

export type SegmentedControlProps = SegmentedControlPrimitiveProps;

function SegmentedControl({ className, ...props }: SegmentedControlProps) {
  return (
    <SegmentedControlPrimitive
      className={cn(segmentedControlVariants(), className)}
      indicatorClassName={segmentedControlIndicatorVariants()}
      {...props}
    />
  );
}

export interface SegmentedControlItemPrimitiveProps
  extends useRender.ComponentProps<"button"> {
  /** Overrides the control's `size` for this item alone. */
  size?: SegmentedControlSize;
}

function SegmentedControlItemPrimitive({
  render,
  size,
  ...props
}: SegmentedControlItemPrimitiveProps) {
  const contextSize = React.useContext(SegmentedControlContext);

  const defaultProps = {
    "data-size": size ?? contextSize,
    "data-slot": "segmented-control-item",
    // A rendered element brings its own semantics; `type` is the bare button's.
    ...(render ? {} : { type: "button" as const }),
  };

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(defaultProps, props),
    render,
  });
}

export type SegmentedControlItemProps = SegmentedControlItemPrimitiveProps;

function SegmentedControlItem({
  className,
  size,
  ...props
}: SegmentedControlItemProps) {
  const contextSize = React.useContext(SegmentedControlContext);
  const resolvedSize = size ?? contextSize;

  return (
    <SegmentedControlItemPrimitive
      className={cn(
        segmentedControlItemVariants({ size: resolvedSize }),
        className,
      )}
      size={resolvedSize}
      {...props}
    />
  );
}

const activeItemSelector =
  ':scope > [data-checked], :scope > [aria-current="page"], :scope > [data-pressed]';

const observedAttributes: string[] = [
  "data-checked",
  "aria-current",
  "data-pressed",
];

const MAX_LAYOUT_ROUNDING_ERROR = 2;

interface ActiveItemRect {
  height: number;
  left: number;
  top: number;
  width: number;
}

function isSameRect(
  a: ActiveItemRect | null,
  b: ActiveItemRect | null,
): boolean {
  return (
    a?.left === b?.left &&
    a?.top === b?.top &&
    a?.width === b?.width &&
    a?.height === b?.height
  );
}

function getCssSize(element: HTMLElement): { height: number; width: number } {
  const style = getComputedStyle(element);
  const width = Number.parseFloat(style.width) || 0;
  const height = Number.parseFloat(style.height) || 0;
  if (
    Math.round(width) !== element.offsetWidth ||
    Math.round(height) !== element.offsetHeight
  ) {
    return { height: element.offsetHeight, width: element.offsetWidth };
  }
  return { height, width };
}

function measureItem(item: HTMLElement, root: HTMLElement): ActiveItemRect {
  const { width, height } = getCssSize(item);
  const rootSize = getCssSize(root);
  const itemRect = item.getBoundingClientRect();
  const rootRect = root.getBoundingClientRect();
  const scaleX = rootSize.width > 0 ? rootRect.width / rootSize.width : 1;
  const scaleY = rootSize.height > 0 ? rootRect.height / rootSize.height : 1;

  const rectLeft =
    (itemRect.left - rootRect.left) / scaleX -
    root.clientLeft +
    root.scrollLeft;
  const rectTop =
    (itemRect.top - rootRect.top) / scaleY - root.clientTop + root.scrollTop;

  const isUndistorted =
    Math.abs(rectLeft - item.offsetLeft) <= MAX_LAYOUT_ROUNDING_ERROR &&
    Math.abs(rectTop - item.offsetTop) <= MAX_LAYOUT_ROUNDING_ERROR;

  return {
    height,
    left: isUndistorted ? rectLeft : item.offsetLeft,
    top: isUndistorted ? rectTop : item.offsetTop,
    width,
  };
}

/** Rendered by the control itself, after its items; never placed by a caller. */
function SegmentedControlIndicator({ className }: { className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [rect, setRect] = React.useState<ActiveItemRect | null>(null);

  React.useLayoutEffect(() => {
    const root = ref.current?.parentElement;
    if (!root) {
      return;
    }

    const update = (): void => {
      const item = root.querySelector<HTMLElement>(activeItemSelector);
      const next = item ? measureItem(item, root) : null;
      setRect((previous) => (isSameRect(previous, next) ? previous : next));
    };

    update();

    const resizeObserver = new ResizeObserver(update);
    const mutationObserver = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList")) {
        observeItems();
      }
      update();
    });
    const observeItems = (): void => {
      resizeObserver.disconnect();
      resizeObserver.observe(root);
      for (const child of root.children) {
        resizeObserver.observe(child);
        mutationObserver.observe(child, {
          attributeFilter: observedAttributes,
          attributes: true,
        });
      }
    };
    mutationObserver.observe(root, { childList: true });
    observeItems();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  return (
    <span
      aria-hidden="true"
      className={className}
      data-slot="segmented-control-indicator"
      hidden={!rect}
      ref={ref}
      style={
        {
          "--active-item-height": `${rect?.height ?? 0}px`,
          "--active-item-left": `${rect?.left ?? 0}px`,
          "--active-item-top": `${rect?.top ?? 0}px`,
          "--active-item-width": `${rect?.width ?? 0}px`,
        } as React.CSSProperties
      }
    />
  );
}

export {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemPrimitive,
  SegmentedControlPrimitive,
  segmentedControlIndicatorVariants,
  segmentedControlItemVariants,
  segmentedControlVariants,
};
