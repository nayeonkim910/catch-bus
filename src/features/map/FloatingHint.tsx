import type { ReactNode } from 'react';

type FloatingHintProps = {
  children: string;
  icon?: ReactNode;
};

export function FloatingHint({ children, icon }: FloatingHintProps) {
  return (
    <p className="pointer-events-none inline-flex w-fit max-w-full items-center gap-2 rounded-full border border-guidance-border bg-guidance-surface px-4 py-2 text-xs font-semibold text-brand-chrome-foreground shadow-md">
      {icon && (
        <span aria-hidden="true" className="shrink-0 text-brand-accent [&>svg]:size-4">
          {icon}
        </span>
      )}
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}
