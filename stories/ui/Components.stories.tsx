import type { Meta, StoryObj } from '@storybook/react';
import React, { useState } from 'react';
import { ArrowRight, Play, Search } from 'lucide-react';
import {
  Block,
  Button,
  ButtonLink,
  Chip,
  Field,
  Icon,
  Input,
  Label,
  Marker,
  Modal,
  Panel,
  Row,
  Select,
  Tag,
  Textarea,
} from '@/components/ui';

/** UI plan phase 4: the shared components, one story each. */
const meta: Meta = {
  title: 'UI/Components',
  parameters: { layout: 'padded', backgrounds: { default: 'dark' } },
  decorators: [(S) => <div className="bg-page p-8 text-white font-sans">{S()}</div>],
};
export default meta;
type Story = StoryObj;

export const Buttons: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(['md', 'sm'] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-3">
          <Button size={size}>Enroll for free</Button>
          <Button size={size} variant="secondary">Preview</Button>
          <Button size={size} variant="ghost">Cancel</Button>
          <Button size={size} variant="danger">Delete course</Button>
          <Button size={size} loading>Saving</Button>
          <Button size={size} disabled>Disabled</Button>
          <ButtonLink size={size} href="#" variant="secondary" icon={<ArrowRight size={16} aria-hidden />}>
            View course
          </ButtonLink>
        </div>
      ))}
    </div>
  ),
};

export const Fields: Story = {
  render: () => (
    <div className="grid max-w-reading gap-5">
      <Field label="Full name" hint="As it should appear on your certificate.">
        <Input placeholder="Amina Hassan" />
      </Field>
      <Field label="Email address" error="Enter an email address like name@example.com.">
        <Input type="email" defaultValue="amina@" />
      </Field>
      <Field label="Level">
        <Select defaultValue="beginner">
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
        </Select>
      </Field>
      <Field label="Question">
        <Textarea placeholder="What would you like to ask the instructor?" />
      </Field>
    </div>
  ),
};

export const Surfaces: Story = {
  render: () => (
    <div className="grid max-w-reading gap-6">
      <Panel>
        <h3 className="font-heading text-h4 font-bold">Panel</h3>
        <p className="mt-2 text-small text-white/70">The default container: 4px radius, border, no shadow.</p>
      </Panel>
      <Panel compact>Compact panel</Panel>
      <Block>
        <Label>Next up</Label>
        <p className="mt-3 font-heading text-h3 font-bold">Week 2: Arrays</p>
        <Button className="mt-5" icon={<Play size={16} aria-hidden />}>Resume lesson 3</Button>
      </Block>
    </div>
  ),
};

export const Rows: Story = {
  render: () => (
    <ol className="max-w-reading border-t border-white/10">
      <Row numeral="00" title="Scratch" meta="7 lessons · 1 h 57 m" href="#" action={<Tag tone="sky">Free</Tag>} />
      <Row numeral="01" title="C" meta="6 lessons" href="#" action={<Tag tone="sky">Free</Tag>} />
      <Row numeral="10" title="Cybersecurity" meta="6 lessons · 2 h 7 m" action={<Button size="sm">Enroll for $5</Button>} />
    </ol>
  ),
};

function MarksDemo() {
    const [level, setLevel] = useState('all');
    return (
      <div className="flex flex-col gap-6">
        <Label>Curriculum</Label>
        <div className="flex gap-2">
          <Tag>Draft</Tag>
          <Tag tone="sky">Free</Tag>
          <Tag tone="coral">Payment failed</Tag>
        </div>
        <div className="flex gap-2" role="group" aria-label="Level">
          {['all', 'beginner', 'intermediate'].map((l) => (
            <Chip key={l} selected={level === l} onClick={() => setLevel(l)}>
              {l === 'all' ? 'All levels' : l[0].toUpperCase() + l.slice(1)}
            </Chip>
          ))}
        </div>
        <ul className="space-y-2 text-small text-white/80">
          {['Arrays and strings', 'Command-line arguments', 'Cryptography'].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <Marker /> {t}
            </li>
          ))}
        </ul>
        <div className="flex items-end gap-4 text-sky">
          <Icon icon={Search} size="sm" />
          <Icon icon={Search} size="md" />
          <Icon icon={Search} size="lg" />
          <Icon icon={Search} size="xl" />
        </div>
      </div>
    );
}

export const Marks: Story = { render: () => <MarksDemo /> };

function ModalDemo() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="secondary" onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Delete this lesson?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => setOpen(false)}>Delete lesson</Button>
            </>
          }
        >
          <p className="text-small text-white/70">Students lose their notes and progress on this lesson. This can&apos;t be undone.</p>
        </Modal>
      </>
    );
}

export const ModalDialog: Story = { render: () => <ModalDemo /> };
