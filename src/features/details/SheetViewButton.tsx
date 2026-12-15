import type { ReactNode } from 'react';
import { cn } from '@shared/utils/cn';

type SheetViewButtonProps = {
  selected: boolean;
  children: ReactNode;
  onClick: () => void;
  autoFocus?: boolean;
  'aria-label'?: string;
};

export function SheetViewButton({ selected, children, ...buttonProps }: SheetViewButtonProps) {
  return (
    <button
      type="button"
      {...buttonProps}
      aria-pressed={selected}
      className="group flex h-13 min-w-0 items-center justify-center px-2 text-sm font-semibold text-foreground focus-visible:outline-none"
    >
      <span
        className={cn(
          'inline-flex h-9 w-full max-w-36 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] transition-colors duration-150 motion-reduce:transition-none',
          'group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-card',
          selected
            ? 'bg-surface-selected text-primary group-hover:bg-primary/15 group-active:bg-primary/25'
            : 'group-hover:bg-muted group-active:bg-muted-hover',
        )}
      >
        {children}
      </span>
    </button>
  );
}
