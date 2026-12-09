'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Modal (UI plan phase 4) on the native <dialog>: showModal() makes the rest of the page
 * inert (focus stays inside), Escape closes it, and focus returns to the opener.
 * max-w-narrow, 4px radius, the modal shadow.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop (the dialog element itself, outside the panel) closes it.
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'm-auto w-[calc(100%-2rem)] max-w-narrow rounded-container border border-white/10 bg-panel p-0 text-white shadow-modal',
        'backdrop:bg-black/70',
        className
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
        <h2 id={titleId} className="font-heading text-h4 font-bold">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label="Close" className="hit-44 -mr-2 rounded-control p-1 text-white/60 transition-colors hover:text-white">
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
      {footer && <div className="flex justify-end gap-3 border-t border-white/10 px-6 py-4">{footer}</div>}
    </dialog>
  );
}
