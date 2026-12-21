import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Navigate, Outlet, useNavigate, useParams } from 'react-router';
import { isNotFound } from '@lib/busApi';
import { stationInfoQueryOptions } from '@lib/busQueries';
import { isBusId } from '@features/selection/paths';
import { useMediaQuery } from '@shared/hooks/useMediaQuery';
import { desktopMediaQuery } from '@shared/breakpoints';
import { useSelectionStore } from '@features/selection/selectionStore';
import { DetailsPanel } from '@features/details/DetailsPanel';
import { DetailsSheet } from '@features/details/DetailsSheet';
import { MapPanel } from '@features/map/MapPanel';
import { SearchPanel } from '@features/search/SearchPanel';
import { FavoritesPanelButton } from '@features/favorites/FavoritesPanelButton';
import { useDashboardFavorites } from '@features/favorites/useDashboardFavorites';
import { FavoritesPanelContent } from '@features/details/FavoritesPanelContent';
import type { DetailsOutletContext } from '@features/details/DetailsContent';
import { AppHeader } from './AppHeader';

export function DashboardShell() {
  // 데스크톱은 좌측 고정 패널, 모바일은 바텀시트. 동작이 달라 컨테이너를 갈라 렌더한다.
  const isDesktop = useMediaQuery(desktopMediaQuery());
  const [submittedQuery, setSubmittedQuery] = useState('');
  const isSearchOpen = submittedQuery.length > 0;
  const detailsPanelRef = useRef<HTMLElement>(null);

  const { count, isFavoritesView, showEmptyHint, toggleFavorites, hideFavorites } =
    useDashboardFavorites(isDesktop);
  const favoritesButtonRef = useRef<HTMLButtonElement>(null);
  const { stationId, routeId } = useParams();
  const navigate = useNavigate();
  const handleSubmittedQueryChange = useCallback(
    (query: string) => {
      setSubmittedQuery(query);
      if (query && showEmptyHint) hideFavorites();
    },
    [showEmptyHint, hideFavorites],
  );

  const selectedStation = useSelectionStore((state) => state.station);
  const stationQuery = useQuery({
    ...stationInfoQueryOptions(stationId ?? ''),
    enabled: isBusId(stationId),
    initialData: selectedStation && selectedStation.id === stationId ? selectedStation : undefined,
  });

  if (stationId && (!isBusId(stationId) || isNotFound(stationQuery.error))) {
    return <Navigate to="/" replace />;
  }

  const selectionKey = routeId ? `route:${routeId}` : stationId;
  const showDesktopPanel = isDesktop && (Boolean(selectionKey) || isFavoritesView);
  const outletContext: DetailsOutletContext = {
    stationQuery: stationId ? stationQuery : null,
    onClose: closePanel,
  };
  const panelContent = <Outlet key={selectionKey} context={outletContext} />;

  function closePanel() {
    setSubmittedQuery('');
    if (isFavoritesView) favoritesButtonRef.current?.focus();
    useSelectionStore.getState().clearStation();
    // 상세에서는 위치 키가 바뀌면 목록이 닫힌다. 먼저 숨기면 이전 상세가 잠시 다시 마운트된다.
    if (selectionKey) void navigate('/', { replace: true });
    else hideFavorites();
  }

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-background [--header-h:4rem]">
      <AppHeader>
        <SearchPanel
          submittedQuery={submittedQuery}
          onSelectCurrentDetail={hideFavorites}
          onSubmittedQueryChange={handleSubmittedQueryChange}
        />
        {isDesktop && (
          <FavoritesPanelButton
            ref={favoritesButtonRef}
            count={count}
            active={isFavoritesView}
            onClick={() => {
              setSubmittedQuery('');
              toggleFavorites();
            }}
          />
        )}
      </AppHeader>
      <div className="relative flex min-h-0 flex-1 flex-col [--sheet-peek:calc(88px+env(safe-area-inset-bottom))]">
        <MapPanel
          showStationHint={isDesktop && !showDesktopPanel && !isSearchOpen && !showEmptyHint}
          showEmptyFavoritesHint={showEmptyHint}
          onDismissFavoriteHint={hideFavorites}
          station={stationQuery.data ?? null}
          detailRouteId={routeId}
          detailsPanelRef={detailsPanelRef}
        />
        {showDesktopPanel && (
          <DetailsPanel ref={detailsPanelRef} onClose={closePanel}>
            {isFavoritesView ? (
              <FavoritesPanelContent empty={count === 0} onClose={closePanel} />
            ) : (
              panelContent
            )}
          </DetailsPanel>
        )}
        {!isDesktop && (
          <DetailsSheet
            key={selectionKey}
            favoriteCount={count}
            contentType={routeId ? 'route' : stationId ? 'station' : 'home'}
          >
            {panelContent}
          </DetailsSheet>
        )}
      </div>
    </div>
  );
}
