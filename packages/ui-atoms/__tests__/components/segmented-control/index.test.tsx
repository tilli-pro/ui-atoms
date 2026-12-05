import { Radio } from "@base-ui/react/radio";
import { fireEvent, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { RadioGroupPrimitive } from "../../../src/components/radio-group/index.js";
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemPrimitive,
  SegmentedControlPrimitive,
} from "../../../src/components/segmented-control/index.js";
import { expectSlot, render, screen } from "../../helpers/render.js";

// jsdom has no ResizeObserver, which the indicator constructs on mount to follow its items.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {
      // nothing to measure in jsdom
    }
    unobserve() {
      // nothing to measure in jsdom
    }
    disconnect() {
      // nothing to measure in jsdom
    }
  } as unknown as typeof ResizeObserver;
});

describe("SegmentedControl (coss base)", () => {
  it("renders the root, its items and one indicator with the coss data-slots", () => {
    render(
      <SegmentedControl aria-label="Period">
        <SegmentedControlItem>Day</SegmentedControlItem>
        <SegmentedControlItem>Week</SegmentedControlItem>
      </SegmentedControl>,
    );
    const day = screen.getByText("Day");
    expectSlot(day, "segmented-control-item");
    expect(day.getAttribute("type")).toBe("button");
    const root = day.parentElement;
    expectSlot(root, "segmented-control");
    expect(
      root.querySelectorAll("[data-slot=segmented-control-indicator]"),
    ).toHaveLength(1);
    // The indicator comes after the items, so `:scope >` item selectors and
    // DOM order are unaffected by it.
    expectSlot(root.lastElementChild, "segmented-control-indicator");
  });

  it("shares the control's size with every item, and lets an item override it", () => {
    render(
      <SegmentedControl size="lg">
        <SegmentedControlItem>A</SegmentedControlItem>
        <SegmentedControlItem size="sm">B</SegmentedControlItem>
      </SegmentedControl>,
    );
    const a = screen.getByText("A");
    const b = screen.getByText("B");
    expect(a.parentElement?.getAttribute("data-size")).toBe("lg");
    expect(a.getAttribute("data-size")).toBe("lg");
    expect(a.className).toContain("h-8.5");
    expect(b.getAttribute("data-size")).toBe("sm");
    expect(b.className).toContain("h-6.5");
  });

  it("takes its semantics and state from the rendered elements", () => {
    render(
      <SegmentedControl
        aria-label="Period"
        render={<RadioGroupPrimitive defaultValue="day" />}
      >
        <SegmentedControlItem render={<Radio.Root value="day" />}>
          Day
        </SegmentedControlItem>
        <SegmentedControlItem render={<Radio.Root value="week" />}>
          Week
        </SegmentedControlItem>
      </SegmentedControl>,
    );
    const group = screen.getByRole("radiogroup", { name: "Period" });
    expectSlot(group, "segmented-control");
    const day = screen.getByRole("radio", { name: "Day" });
    const week = screen.getByRole("radio", { name: "Week" });
    expectSlot(week, "segmented-control-item");
    // A rendered element is not a bare button, so no `type` is forced onto it.
    expect(week.getAttribute("type")).toBeNull();
    expect(day).toBeChecked();
    fireEvent.click(week);
    expect(week).toBeChecked();
    expect(day).not.toBeChecked();
  });

  it("shows the indicator only while an item is active", async () => {
    const { rerender } = render(
      <SegmentedControl render={<nav />}>
        <SegmentedControlItem render={<a href="/a">A</a>} />
        <SegmentedControlItem render={<a href="/b">B</a>} />
      </SegmentedControl>,
    );
    const indicator = document.querySelector(
      "[data-slot=segmented-control-indicator]",
    );
    expect(indicator).toHaveAttribute("hidden");
    rerender(
      <SegmentedControl render={<nav />}>
        <SegmentedControlItem
          render={
            <a aria-current="page" href="/a">
              A
            </a>
          }
        />
        <SegmentedControlItem render={<a href="/b">B</a>} />
      </SegmentedControl>,
    );
    // The indicator learns of the change from a MutationObserver, a microtask later.
    await waitFor(() => {
      expect(indicator).not.toHaveAttribute("hidden");
    });
  });

  it("keeps the primitives classless", () => {
    render(
      <SegmentedControlPrimitive>
        <SegmentedControlItemPrimitive>A</SegmentedControlItemPrimitive>
      </SegmentedControlPrimitive>,
    );
    const item = screen.getByText("A");
    expect(item.className).toBe("");
    expect(item.parentElement?.className).toBe("");
    expect(item.parentElement?.lastElementChild?.className).toBe("");
  });

  it("a11y: inactive item text is full strength, not /72 — 2.67:1 against bg-muted fails color-contrast", () => {
    render(
      <SegmentedControl>
        <SegmentedControlItem>A</SegmentedControlItem>
      </SegmentedControl>,
    );
    const item = screen.getByText("A");
    expect(item.className).not.toContain("text-muted-foreground/72");
    expect(item.className).toContain("text-muted-foreground");
  });
});
