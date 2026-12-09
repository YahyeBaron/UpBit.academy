'use client';

import { createContext, useContext, useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Form fields (UI plan phase 4): label above in sentence case, hint and error below.
 * Inputs inside a <Field> get the right id, aria-describedby and aria-invalid.
 */
type FieldContextValue = { id: string; describedBy?: string; invalid: boolean };
const FieldContext = createContext<FieldContextValue | null>(null);

export function Field({
  label,
  hint,
  error,
  className,
  children,
  id: givenId,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
  id?: string;
}) {
  const auto = useId();
  const id = givenId ?? `field-${auto}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <FieldContext.Provider value={{ id, describedBy, invalid: !!error }}>
      <div className={cn('flex flex-col gap-1.5', className)}>
        <label htmlFor={id} className="text-small font-medium text-white/70">
          {label}
        </label>
        {children}
        {hint && !error && (
          <p id={hintId} className="text-small text-white/50">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="text-small text-brand-coral" role="alert">
            {error}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  );
}

const CONTROL =
  'w-full rounded-control border border-white/10 bg-white/5 px-4 text-small text-white placeholder-white/50 ' +
  'transition-colors duration-150 hover:border-white/20 focus:border-sky/30 disabled:opacity-50 ' +
  'aria-invalid:border-brand-coral/60';

function useFieldProps(props: { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: ComponentProps<'input'>['aria-invalid'] }) {
  const field = useContext(FieldContext);
  return {
    id: props.id ?? field?.id,
    'aria-describedby': props['aria-describedby'] ?? field?.describedBy,
    'aria-invalid': props['aria-invalid'] ?? (field?.invalid ? true : undefined),
  };
}

export function Input({ className, ...rest }: ComponentProps<'input'>) {
  return <input {...rest} {...useFieldProps(rest)} className={cn(CONTROL, 'h-11', className)} />;
}

export function Textarea({ className, rows = 4, ...rest }: ComponentProps<'textarea'>) {
  return <textarea rows={rows} {...rest} {...useFieldProps(rest)} className={cn(CONTROL, 'min-h-24 py-3 leading-6', className)} />;
}

export function Select({ className, children, ...rest }: ComponentProps<'select'>) {
  return (
    <select {...rest} {...useFieldProps(rest)} className={cn(CONTROL, 'h-11 bg-page pr-10', className)}>
      {children}
    </select>
  );
}
