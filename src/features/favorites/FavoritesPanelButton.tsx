import type { Ref } from 'react';
import { Button } from '@shared/components/ui/Button';
import { cn } from '@shared/utils/cn';

import { FavoritesLabel } from './FavoritesLabel';

type FavoritesPanelButtonProps = {
  count: number;
  active: boolean;
  onClick: () => void;
  ref: Ref<HTMLButtonElement>;
};

export function FavoritesPanelButton({ count, active, onClick, ref }: FavoritesPanelButtonProps) {
  return (
    <Button
      ref={ref}
      variant={active ? 'primary' : 'secondary'}
      className={cn(
        'pointer-events-auto gap-1.5 rounded-floating border px-3 text-[13px] shadow-floating',
        active ? 'border-transparent' : 'border-border/70 bg-card hover:border-border-strong',
      )}
      aria-label={`즐겨찾기 ${count}개`}
      aria-expanded={active}
      onClick={onClick}
    >
      <FavoritesLabel count={count} appearance={active ? 'onPrimary' : 'default'} />
    </Button>
  );
}
