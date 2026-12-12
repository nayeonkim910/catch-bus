import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Navigate, Outlet, useParams } from 'react-router';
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
import { FavoritesButton } from '@features/favorites/FavoritesButton';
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

  const { count, isPanelOpen, showEmptyHint, handleButtonClick, dismissHint, closePanel } =
    useDashboardFavorites(isDesktop);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closePanelAndFocusTrigger = useCallback(() => {
    closePanel();
    triggerRef.current?.focus();
  }, [closePanel]);

  const { stationId, routeId } = useParams();
  const selectedStation = useSelectionStore((state) => state.station);
  const stationQuery = useQuery({
    ...stationInfoQueryOptions(stationId ?? ''),
    enabled: isBusId(stationId),
    initialData: selectedStation && selectedStation.id === stationId ? selectedStation : undefined,
  });

  if (stationId && (!isBusId(stationId) || isNotFound(stationQuery.error))) {
    return <Navigate to="/" replace />;
  }

  const panelKey = routeId ? `route:${routeId}` : stationId;
  const showDetailsPanel = isDesktop && (Boolean(panelKey) || isPanelOpen);
  const outletContext: DetailsOutletContext = {
    isDesktop,
    stationQuery: stationId ? stationQuery : null,
  };
  const panelContent = <Outlet context={outletContext} />;

  return (
    <div className="relative h-dvh overflow-hidden bg-background [--header-h:4rem] lg:[--details-panel:clamp(320px,26vw,400px)]">
      <AppHeader>
        <SearchPanel
          submittedQuery={submittedQuery}
          onSubmittedQueryChange={(query) => {
            setSubmittedQuery(query);
            if (query) {
              closePanel();
              dismissHint();
            }
          }}
        />
        {isDesktop && (
          <FavoritesButton
            ref={triggerRef}
            count={count}
            expanded={isPanelOpen}
            onClick={() => {
              setSubmittedQuery('');
              handleButtonClick();
            }}
          />
        )}
      </AppHeader>
      {/* AppHeader는 양쪽에 렌더되지만 흐름상 높이(--header-h)를 차지하는 건 모바일뿐이라 모바일만 빼준다. 데스크톱 헤더는 높이 0 오버레이. */}
      <div className="relative h-[calc(100dvh-var(--header-h))] lg:h-dvh">
        <MapPanel
          showStationHint={isDesktop && !showDetailsPanel && !isSearchOpen && !showEmptyHint}
          showEmptyFavoritesHint={showEmptyHint}
          onDismissFavoriteHint={dismissHint}
          station={stationQuery.data ?? null}
          detailRouteId={routeId}
          detailsPanelRef={detailsPanelRef}
        />
        {showDetailsPanel && (
          <DetailsPanel ref={detailsPanelRef}>
            {panelKey && (
              <div
                key={panelKey}
                className={isPanelOpen ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}
              >
                {panelContent}
              </div>
            )}
            {isPanelOpen && (
              <FavoritesPanelContent empty={count === 0} onClose={closePanelAndFocusTrigger} />
            )}
          </DetailsPanel>
        )}
        {!isDesktop && (
          <DetailsSheet
            key={panelKey}
            startOpen={Boolean(stationId || routeId)}
            isRoute={Boolean(routeId)}
            title={routeId ? '노선 상세' : '정류장 상세'}
          >
            {panelContent}
          </DetailsSheet>
        )}
      </div>
    </div>
  );
}
