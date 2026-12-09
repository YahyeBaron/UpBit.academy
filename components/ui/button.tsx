import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Button (UI plan phase 4). One primary (coral, navy text) action per view.
 * md: 44px tall, sm: 36px. 12px radius, no shadow, colour transitions only.
 * Pass `href` to render a link that looks like a button.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand-coral text-brand-navy hover:bg-brand-coral-hover',
  secondary: 'border border-white/15 text-white hover:bg-white/5 hover:border-white/30',
  ghost: 'text-white/70 hover:text-white hover:bg-white/5',
  danger: 'border border-brand-coral/50 text-brand-coral hover:bg-brand-coral/10',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'h-11 px-5 gap-2',
  sm: 'h-9 px-4 gap-1.5',
};

export function buttonClasses({ variant = 'primary', size = 'md', className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    'inline-flex items-center justify-center rounded-control font-heading text-small font-bold whitespace-nowrap',
    'transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className
  );
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean; icon?: ReactNode; children?: ReactNode };

export function Button({ variant, size, loading = false, icon, className, children, disabled, type = 'button', ...rest }: Common & ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, icon, className, children, ...rest }: Omit<Common, 'loading'> & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
