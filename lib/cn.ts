import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge that knows the design tokens in app/globals.css (UI plan phase 3).
 * Without this it would read `text-h1` as a colour and drop it next to `text-sky`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['display', 'h1', 'h2', 'h3', 'h4', 'body', 'small', 'label', 'numeral'],
      radius: ['container', 'tag', 'control'],
      shadow: ['menu', 'popover', 'modal'],
      container: ['page', 'reading', 'narrow'],
    },
  },
});

/** Join class names; later Tailwind classes win over earlier ones of the same kind. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
