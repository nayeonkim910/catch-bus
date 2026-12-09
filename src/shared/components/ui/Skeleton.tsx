import { cn } from '@shared/utils/cn';

export function Skeleton({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={cn('block rounded-md bg-border/70 motion-safe:animate-pulse', className)}
    />
  );
}
