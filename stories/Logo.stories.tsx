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
export const Wordmark: Story = { args: { kind: 'wordmark', tone: 'for-dark-bg', width: 160 } };
/** Below the 140px minimum: the component renders it at 140px. */
export const MinimumSize: Story = { args: { kind: 'horizontal', tone: 'for-dark-bg', width: 80 } };
