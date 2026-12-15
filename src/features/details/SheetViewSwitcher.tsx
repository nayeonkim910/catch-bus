import { MapPin } from 'lucide-react';
import { FavoritesLabel } from '@features/favorites/FavoritesLabel';
import { SheetViewButton } from './SheetViewButton';

export type SheetView = 'station' | 'favorites';

export function SheetViewSwitcher({
  selected,
  favoriteCount,
  onSelect,
  focusOnMount,
}: {
  selected: SheetView | null;
  favoriteCount: number;
  onSelect: (view: SheetView) => void;
  focusOnMount?: SheetView;
}) {
  const isStationSelected = selected === 'station';
  const isFavoritesSelected = selected === 'favorites';

  return (
    <div role="group" aria-label="지도 정보" className="relative grid shrink-0 grid-cols-2 bg-card">
      <SheetViewButton
        selected={isStationSelected}
        autoFocus={focusOnMount === 'station'}
        onClick={() => onSelect('station')}
      >
        <MapPin
          aria-hidden
          size={16}
          className={isStationSelected ? 'fill-current [&>circle]:fill-card' : undefined}
        />
        정류장
      </SheetViewButton>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-1/2 my-auto h-4.5 -translate-x-1/2 border-l border-border"
      />
      <SheetViewButton
        selected={isFavoritesSelected}
        autoFocus={focusOnMount === 'favorites'}
        aria-label={`즐겨찾기 ${favoriteCount}개`}
        onClick={() => onSelect('favorites')}
      >
        <FavoritesLabel
          count={favoriteCount}
          appearance={isFavoritesSelected ? 'selected' : 'default'}
        />
      </SheetViewButton>
    </div>
  );
}
