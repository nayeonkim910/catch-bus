import { useCallback, useState } from 'react';
import { useLocation } from 'react-router';
import { useFavorites } from './useFavorites';

type FavoritesViewState = {
  locationKey: string;
  mode: 'list' | 'hint';
};

export function useDashboardFavorites(isDesktop: boolean) {
  const { favorites } = useFavorites();
  const { key: locationKey } = useLocation();
  const [view, setView] = useState<FavoritesViewState | null>(null);
  const count = favorites.length;
  const isFavoritesView = view?.mode === 'list';
  const showEmptyHint = view?.mode === 'hint';

  // 마지막 항목을 삭제해도 열린 목록은 유지하고, 저장 항목이 생기면 빈 목록 안내만 닫는다.
  if (view && (!isDesktop || view.locationKey !== locationKey || (showEmptyHint && count > 0))) {
    setView(null);
  }

  const hideFavorites = useCallback(() => setView(null), []);

  function toggleFavorites() {
    if (isFavoritesView) hideFavorites();
    else setView({ locationKey, mode: count === 0 ? 'hint' : 'list' });
  }

  return { count, isFavoritesView, showEmptyHint, toggleFavorites, hideFavorites };
}
