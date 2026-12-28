import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { isNotFound } from '@lib/busApi';
import { stationInfoQueryOptions } from '@lib/busQueries';
import { isBusId } from '@features/selection/paths';
import { useMediaQuery } from '@shared/hooks/useMediaQuery';
import { desktopMediaQuery } from '@shared/breakpoints';
import { useSelectionStore } from '@features/selection/selectionStore';
import { DetailsPanel } from '@features/details/DetailsPanel';
import { DetailsSheet } from '@features/details/sheet/DetailsSheet';
import { useSheetState } from '@features/details/sheet/useSheetState';
import { MapPanel } from '@features/map/MapPanel';
import { SearchPanel } from '@features/search/SearchPanel';
import { FavoritesPanelButton } from '@features/favorites/FavoritesPanelButton';
import { useDashboardFavorites } from '@features/favorites/useDashboardFavorites';
import { PanelContent } from '@features/details/PanelContent';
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
  const { state: navigationState } = useLocation();
  const { stationId, routeId } = useParams();
  const { sheet, updateSheet } = useSheetState(isDesktop, !stationId && !routeId);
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
  const panelProps = {
    routeId,
    station: stationQuery.data,
    onRetryStation: stationQuery.isLoadingError ? () => void stationQuery.refetch() : undefined,
    favoriteCount: count,
    onClose: closePanel,
  };

  function closePanel() {
    setSubmittedQuery('');
    if (isFavoritesView) favoritesButtonRef.current?.focus();
    useSelectionStore.getState().clearStation();
    // 노선에서 전달한 탭 정보가 기록에 남으면 시트를 다시 그릴 때 닫은 탭이 초점을 받는다.
    if (selectionKey || navigationState?.sheetTab) void navigate('/', { replace: true });
    else hideFavorites();
  }

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-background [--header-h:4rem]">
      <AppHeader>
        <SearchPanel
          submittedQuery={submittedQuery}
          onSelectCurrentDetail={() => {
            hideFavorites();
            updateSheet({ view: 'station', open: true });
          }}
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
            <PanelContent {...panelProps} isFavoritesView={isFavoritesView} autoFocusFavorites />
          </DetailsPanel>
        )}
        {!isDesktop && (
          <DetailsSheet
            key={selectionKey}
            {...panelProps}
            contentType={routeId ? 'route' : stationId ? 'station' : 'home'}
            sheet={sheet}
            onSheetChange={updateSheet}
          />
        )}
      </div>
    </div>
  );
}
