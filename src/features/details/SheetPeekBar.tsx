import { MapPin } from 'lucide-react';
import { FavoritesLabel } from '@features/favorites/FavoritesLabel';
import { Button } from '@shared/components/ui/Button';

type SheetPeekBarProps = {
  hidden: boolean;
  favoriteCount: number;
  onOpen: (tab: 'station' | 'favorites', trigger: HTMLButtonElement) => void;
};

export function SheetPeekBar({ hidden, favoriteCount, onOpen }: SheetPeekBarProps) {
  return (
    <div
      hidden={hidden}
      className="shrink-0 border-t border-border bg-card px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
    >
      <div aria-hidden className="mx-auto my-2 h-1 w-9 rounded-full bg-border" />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="muted" onClick={(event) => onOpen('station', event.currentTarget)}>
          <MapPin aria-hidden size={16} />
          정류장
        </Button>
        <Button
          variant="muted"
          aria-label={`즐겨찾기 ${favoriteCount}개`}
          onClick={(event) => onOpen('favorites', event.currentTarget)}
        >
          <FavoritesLabel count={favoriteCount} />
        </Button>
      </div>
    </div>
  );
}
