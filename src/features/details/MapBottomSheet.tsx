import { useRef, type ReactNode } from 'react';
import { SheetHandle } from './SheetHandle';

export function MapBottomSheet({
  expanded,
  footer,
  onExpandedChange,
  title,
  children,
}: {
  expanded: boolean;
  footer: ReactNode;
  onExpandedChange: (expanded: boolean) => void;
  title: string;
  children: ReactNode;
}) {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  return (
    <section
      aria-label={title}
      className={`relative z-20 flex shrink-0 flex-col rounded-t-xl bg-card pb-[env(safe-area-inset-bottom)] shadow-floating inset-ring inset-ring-border transition-[height] motion-reduce:transition-none ${expanded ? 'h-[calc(58dvh+env(safe-area-inset-bottom))]' : 'h-(--sheet-peek)'}`}
      onKeyDown={(event) => {
        if (expanded && event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault();
          if (bodyRef.current?.contains(event.target as Node)) toggleRef.current?.focus();
          onExpandedChange(false);
        }
      }}
    >
      <SheetHandle
        ref={toggleRef}
        expanded={expanded}
        onClick={() => onExpandedChange(!expanded)}
      />
      <div
        ref={bodyRef}
        className={`flex min-h-0 flex-1 flex-col overflow-hidden ${expanded ? 'border-b border-border dark:border-border-strong' : ''}`}
      >
        {expanded && children}
      </div>
      {footer}
    </section>
  );
}
