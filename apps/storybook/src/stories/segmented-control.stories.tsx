import { Radio } from "@base-ui/react/radio";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RadioGroupPrimitive } from "@tilli.dev/ui-atoms/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@tilli.dev/ui-atoms/segmented-control";
import { TogglePrimitive } from "@tilli.dev/ui-atoms/toggle";
import { ToggleGroupPrimitive } from "@tilli.dev/ui-atoms/toggle-group";
import { expect, userEvent, within } from "storybook/test";

// A segmented control is a look, not a behaviour: the element passed to
// `render` supplies the semantics and the state. Radio group for one required
// value, toggle group for a filter that can be cleared, `<nav>` and links for
// navigation. Behaviour props go on the rendered element.
const meta = {
  title: "Components/SegmentedControl",
  component: SegmentedControl,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

const PERIODS = [
  { label: "Day", value: "day" },
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
];

function Periods({
  disabled = false,
  grow = false,
  size = "default",
}: {
  disabled?: boolean;
  grow?: boolean;
  size?: "default" | "lg" | "sm";
}) {
  return (
    <SegmentedControl
      aria-label="Period"
      className={grow ? "w-full" : undefined}
      render={<RadioGroupPrimitive defaultValue="day" disabled={disabled} />}
      size={size}
    >
      {PERIODS.map((period) => (
        <SegmentedControlItem
          className={grow ? "grow" : undefined}
          key={period.value}
          render={<Radio.Root value={period.value} />}
        >
          {period.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

export const Default: Story = {
  render: () => <Periods />,
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <Periods size="sm" />
      <Periods />
      <Periods size="lg" />
    </div>
  ),
};

export const FullWidth: Story = {
  render: () => (
    <div className="w-72">
      <Periods grow={true} />
    </div>
  ),
};

export const Disabled: Story = {
  render: () => <Periods disabled={true} />,
};

export const Navigation: Story = {
  render: () => (
    <SegmentedControl aria-label="Project sections" render={<nav />}>
      <SegmentedControlItem render={<a aria-current="page" href="#overview" />}>
        Overview
      </SegmentedControlItem>
      <SegmentedControlItem render={<a href="#activity" />}>
        Activity
      </SegmentedControlItem>
    </SegmentedControl>
  ),
};

export const ClearableFilter: Story = {
  render: () => (
    <SegmentedControl
      render={
        <ToggleGroupPrimitive aria-label="Status" defaultValue={["open"]} />
      }
    >
      <SegmentedControlItem render={<TogglePrimitive value="open" />}>
        Open
      </SegmentedControlItem>
      <SegmentedControlItem render={<TogglePrimitive value="closed" />}>
        Closed
      </SegmentedControlItem>
    </SegmentedControl>
  ),
};

export const Interactive: Story = {
  render: () => <Periods />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const week = canvas.getByRole("radio", { name: "Week" });
    await userEvent.click(week);
    await expect(week).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Day" })).not.toBeChecked();
  },
};
