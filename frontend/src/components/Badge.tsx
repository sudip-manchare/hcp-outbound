import { clsx } from 'clsx';

export type BadgeVariant = 'verified' | 'mismatch' | 'velocity' | 'unreviewed' | 'critical' | 'high' | 'medium' | 'low' | 'specialty' | 'tiger';

interface BadgeProps {
  variant: BadgeVariant;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  verified: 'bg-success-soft text-success-fg',
  mismatch: 'bg-danger-soft text-danger-fg',
  velocity: 'bg-warning-soft text-warning-fg',
  unreviewed: 'bg-warning-soft text-warning-fg',
  critical: 'bg-danger-soft text-danger-fg',
  high: 'bg-danger-soft text-danger-fg',
  medium: 'bg-warning-soft text-warning-fg',
  low: 'bg-subtle text-fg-3',
  specialty: 'bg-accent-soft text-accent-soft-fg',
  tiger: 'bg-accent-soft text-accent-soft-fg',
};

export function Badge({ variant, label, className, size = 'sm' }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        VARIANT_STYLES[variant],
        className,
      )}
    >
      {label}
    </span>
  );
}
