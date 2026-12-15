import type { Ref } from 'react';
import { Button } from '@shared/components/ui/Button';
import { cn } from '@shared/utils/cn';

import { FavoritesLabel } from './FavoritesLabel';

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
        'pointer-events-auto gap-1.5 rounded-search-bar border px-3 text-[13px] shadow-floating',
        expanded ? 'border-transparent' : 'border-border/70 bg-card hover:border-border-strong',
        !expanded && !hasFavorites && 'hover:bg-muted',
      )}
      aria-label={`즐겨찾기 ${count}개`}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <FavoritesLabel count={count} appearance={expanded ? 'onPrimary' : 'default'} />
    </Button>
  );
}
