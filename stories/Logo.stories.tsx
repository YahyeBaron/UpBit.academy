import type { Meta, StoryObj } from '@storybook/react';
import Logo from '@/components/logo';

const meta: Meta<typeof Logo> = {
  title: 'Brand/Logo',
  component: Logo,
  parameters: {
    layout: 'centered',
    backgrounds: { default: 'navy', values: [{ name: 'navy', value: '#141C3A' }, { name: 'white', value: '#FFFFFF' }] },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Logo>;

export const Horizontal: Story = { args: { kind: 'horizontal', tone: 'for-dark-bg', height: 44 } };
export const HorizontalOnLight: Story = {
  args: { kind: 'horizontal', tone: 'for-light-bg', height: 44 },
  parameters: { backgrounds: { default: 'white' } },
};
export const Stacked: Story = { args: { kind: 'stacked', tone: 'for-dark-bg', width: 160 } };
export const Icon: Story = { args: { kind: 'icon', tone: 'for-dark-bg', height: 64 } };
export const NameOnly: Story = { args: { kind: 'name', tone: 'for-dark-bg', width: 160 } };
export const NameShort: Story = { args: { kind: 'name-short', tone: 'for-dark-bg', width: 120 } };
/** Below the 120px minimum: the component renders the logo at its minimum size. */
export const MinimumSize: Story = { args: { kind: 'horizontal', tone: 'for-dark-bg', width: 60 } };
