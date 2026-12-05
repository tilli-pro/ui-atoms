import { Label } from "@tilli.dev/ui-atoms/label";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
  title: "Components/Label",
  component: Label,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: "Form Label" },
};
