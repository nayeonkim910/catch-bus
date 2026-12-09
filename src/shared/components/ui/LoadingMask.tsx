import { cn } from '@shared/utils/cn';

export function LoadingMask({
  className,
  variant = 'inline',
}: {
  className?: string;
  variant?: 'inline' | 'section';
}) {
  return (
    <span
      className={cn('grid place-items-center', variant === 'section' && 'min-h-20', className)}
      aria-hidden
    >
      <span
        className={cn(
          'rounded-full border-2 border-primary/20 border-t-primary border-r-primary motion-safe:animate-spin',
          variant === 'section' ? 'size-7' : 'size-4',
        )}
      />
    </span>
  );
}
