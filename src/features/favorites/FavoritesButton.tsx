import { Star } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@shared/components/ui/Button';
import { cn } from '@shared/utils/cn';

type FavoritesButtonProps = {
  count: number;
  expanded: boolean;
  onClick: () => void;
  ref: Ref<HTMLButtonElement>;
};

export function FavoritesButton({ count, expanded, onClick, ref }: FavoritesButtonProps) {
  const hasFavorites = count > 0;

  return (
    <Button
      ref={ref}
      variant={expanded ? 'primary' : 'secondary'}
      className={cn(
        'group/favorites pointer-events-auto gap-1.5 rounded-search-bar border px-3 text-[13px] shadow-floating',
        expanded ? 'border-transparent' : 'border-border/70 bg-card hover:border-border-strong',
        !expanded && !hasFavorites && 'hover:bg-muted',
      )}
      aria-label={`즐겨찾기 ${count}개`}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <Star
        aria-hidden
        size={16}
        fill={hasFavorites ? 'currentColor' : 'none'}
        className={cn(
          'shrink-0',
          !expanded && (hasFavorites ? 'text-favorite-active' : 'text-muted-foreground'),
        )}
      />
      즐겨찾기
      <span
        className={cn(
          'inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-0.75 text-[11px] tabular-nums',
          expanded
            ? 'bg-primary-foreground text-primary'
            : hasFavorites
              ? 'bg-favorite-badge-surface text-primary'
              : 'bg-muted text-muted-foreground group-hover/favorites:bg-muted-hover',
        )}
      >
        {count}
      </span>
    </Button>
  );
}
