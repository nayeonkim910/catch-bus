import { Star } from 'lucide-react';
import { cn } from '@shared/utils/cn';

export function FavoritesLabel({
  count,
  appearance = 'default',
  showCount = true,
}: {
  count: number;
  showCount?: boolean;
  appearance?: 'default' | 'selected' | 'onPrimary';
}) {
  const hasFavorites = count > 0;

  return (
    <>
      <Star
        aria-hidden
        size={16}
        fill={hasFavorites ? 'currentColor' : 'none'}
        className={cn(
          'shrink-0',
          appearance === 'default' &&
            (hasFavorites ? 'text-favorite-active' : 'text-muted-foreground'),
        )}
      />
      즐겨찾기
      {showCount && (
        <span
          className={cn(
            'inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-0.75 text-[11px] tabular-nums',
            appearance === 'selected' && 'bg-primary text-primary-foreground',
            appearance === 'onPrimary' && 'bg-primary-foreground text-primary',
            appearance === 'default' &&
              (hasFavorites
                ? 'bg-favorite-badge-surface text-primary'
                : 'bg-muted text-muted-foreground'),
          )}
        >
          {count}
        </span>
      )}
    </>
  );
}
