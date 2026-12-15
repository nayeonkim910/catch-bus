import type { Ref } from 'react';

type SheetHandleProps = {
  ref: Ref<HTMLButtonElement>;
  expanded: boolean;
  onClick: () => void;
};

export function SheetHandle({ ref, expanded, onClick }: SheetHandleProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={expanded ? '시트 접기' : '시트 펼치기'}
      aria-expanded={expanded}
      onClick={onClick}
      className="group mx-auto -mt-2 flex h-11 w-12 shrink-0 items-center justify-center rounded-full pt-2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <svg
        aria-hidden
        width="32"
        height="12"
        viewBox="0 0 32 12"
        fill="none"
        className="transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none"
      >
        <path
          d="M2 8.25 16 3.75 30 8.25"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
