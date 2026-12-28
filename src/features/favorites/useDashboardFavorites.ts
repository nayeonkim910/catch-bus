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
  // 목록은 연 방문 기록(locationKey)에서만 보인다. 다른 기록으로 가면 숨고,
  // 뒤로가기로 같은 기록에 돌아오면 다시 보인다.
  const activeView = view?.locationKey === locationKey ? view : null;
  const isFavoritesView = activeView?.mode === 'list';
  const showEmptyHint = activeView?.mode === 'hint';

  // 즐겨찾기 표시는 화면 폭별 상태라 모바일 폭에서는 기억을 지운다. 빈 목록 안내는
  // 복원 대상이 아니므로 기록을 떠나면 지우고, 저장 항목이 생기면 안내만 닫는다.
  // 마지막 항목을 삭제해도 열린 목록은 유지한다.
  if (
    view &&
    (!isDesktop || (view.mode === 'hint' && (view.locationKey !== locationKey || count > 0)))
  ) {
    setView(null);
  }

  // 다른 기록에서 연 목록의 기억은 그 기록으로 돌아갈 때 쓰이므로 지우지 않는다.
  const hideFavorites = useCallback(
    () => setView((current) => (current?.locationKey === locationKey ? null : current)),
    [locationKey],
  );

  function toggleFavorites() {
    if (isFavoritesView) hideFavorites();
    else setView({ locationKey, mode: count === 0 ? 'hint' : 'list' });
  }

  return { count, isFavoritesView, showEmptyHint, toggleFavorites, hideFavorites };
}
