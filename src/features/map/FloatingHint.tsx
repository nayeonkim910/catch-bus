import type { ReactNode } from 'react';

const tones = {
  default:
    'border-guidance-border bg-guidance-surface text-brand-chrome-foreground [&_svg]:text-brand-accent',
  neutral: 'border-border-selected bg-card text-card-foreground [&_svg]:text-primary',
  info: 'border-info bg-info-muted text-info',
  warning: 'border-warning bg-warning-muted text-warning-muted-foreground',
  danger: 'border-danger bg-danger-muted text-danger',
};

type FloatingHintProps = {
  children: string;
  icon?: ReactNode;
  tone?: keyof typeof tones;
  role?: 'status' | 'alert';
};

export function FloatingHint({ children, icon, tone = 'default', role }: FloatingHintProps) {
  return (
    <p
      role={role}
      className={`pointer-events-none inline-flex w-fit max-w-full items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-md ${tones[tone]}`}
    >
      {icon && (
        <span aria-hidden="true" className="shrink-0 [&>svg]:size-4">
          {icon}
        </span>
      )}
      <span className="min-w-0 wrap-break-word">{children}</span>
    </p>
  );
}
