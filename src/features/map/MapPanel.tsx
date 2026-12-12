import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, type RefObject } from 'react';
import { Hand } from 'lucide-react';
import { useLocation } from 'react-router';
import { getRouteTheme } from '@shared/utils/routeTheme';
import { useSelectedRoute, useSelectionStore } from '@features/selection/selectionStore';
import { isBusId } from '@features/selection/paths';
import { useSelectStation } from '@features/selection/useSelectStation';
import { routeInfoQueryOptions, stationInfoQueryOptions } from '@lib/busQueries';
import type { BusArrival, BusStation } from '@shared/types/bus';
import { CurrentLocationButton } from './CurrentLocationButton';
import { FloatingHint } from './FloatingHint';
import { RouteOverlayPanel } from './RouteOverlayPanel';
import { useBusLocations } from './useBusLocations';
import { useBusMarkers } from './useBusMarkers';
import { useCurrentLocation } from './useCurrentLocation';
import { useKakaoMap } from './useKakaoMap';
import { useCurrentLocationMarker, useStationMarkers } from './useMapMarkers';
import { useNearbyStations } from './useNearbyStations';
import { useRouteLine } from './useRouteLine';
import { useRouteMapViewport } from './useRouteMapViewport';
import { useRoutePolyline } from './useRoutePolyline';
import { useRouteStations } from './useRouteStations';

type MapPanelProps = {
  showStationHint: boolean;
  station: BusStation | null;
  detailRouteId?: string;
  detailsPanelRef: RefObject<HTMLElement | null>;
};

export function MapPanel({
  showStationHint,
  station,
  detailRouteId,
  detailsPanelRef,
}: MapPanelProps) {
  const { state } = useLocation();
  const queryClient = useQueryClient();
  const validDetailRoute = isBusId(detailRouteId);
  const boardingStop: Pick<BusArrival, 'stationId' | 'stationOrder'> | undefined = validDetailRoute
    ? state?.boardingStop
    : undefined;

  const selectionSeq = useSelectionStore((state) => state.selectionSeq);
  const selectedRoute = useSelectedRoute(detailRouteId ? undefined : station?.id);
  const { data: detailRoute } = useQuery({
    ...routeInfoQueryOptions(detailRouteId ?? ''),
    enabled: validDetailRoute,
  });
  const selectStation = useSelectStation();
  const clearRoute = useSelectionStore((state) => state.clearRoute);
  const routeId = detailRoute?.id ?? selectedRoute?.routeId ?? null;
  const routeLine = useRouteLine(routeId);
  const routeStations = useRouteStations(routeId);
  const busLocations = useBusLocations(routeId);

  let selectedStation = station;
  if (boardingStop) {
    selectedStation =
      queryClient.getQueryData(stationInfoQueryOptions(boardingStop.stationId).queryKey) ??
      routeStations.data?.find(
        (stop) => stop.id === boardingStop.stationId && stop.sequence === boardingStop.stationOrder,
      ) ??
      null;
  }

  const location = useCurrentLocation();
  const {
    containerRef,
    map,
    errorMessage: mapError,
    searchCenter,
    canShowStations,
  } = useKakaoMap({ station: selectedStation, selectionSeq });
  const nearbyStations = useNearbyStations(canShowStations ? searchCenter : null);
  const visibleStations = useMemo(() => {
    const stations = canShowStations ? (nearbyStations.data ?? []) : [];

    // 주변 조회가 로딩·실패 상태여도 사용자가 선택한 정류장은 지도에 유지한다.
    if (!selectedStation) return stations;

    return stations.some((nearbyStation) => nearbyStation.id === selectedStation.id)
      ? stations
      : [...stations, selectedStation];
  }, [canShowStations, nearbyStations.data, selectedStation]);

  // 차량은 좌표 없이 정류장 순번만 주므로, stationId로 경유 정류장 좌표를 찾는 조회 맵을 만든다.
  const stationsById = useMemo(() => {
    if (!routeStations.data) return null;
    return new Map(routeStations.data.map((routeStation) => [routeStation.id, routeStation]));
  }, [routeStations.data]);

  const routeTypeCode = detailRoute?.typeCode ?? selectedRoute?.routeTypeCode;
  const routeAccentColor =
    routeTypeCode === undefined ? '#2563EB' : getRouteTheme(routeTypeCode).accentColor;

  let overviewPoints = routeLine.data;
  if (!overviewPoints?.length && !routeLine.isPending) {
    overviewPoints = routeStations.data;
  }
  useRouteMapViewport(
    map,
    boardingStop ? undefined : detailRoute?.id,
    overviewPoints,
    detailsPanelRef,
  );
  const isLocationCentered = useCurrentLocationMarker(map, location.coordinates);
  // 정류장 마커는 항상 유지되고, 아래 노선 오버레이(선·차량)만 선택에 따라 얹혔다 사라진다.
  useStationMarkers({
    map,
    stations: visibleStations,
    selectedStationId: selectedStation?.id ?? null,
    onStationSelect: selectStation,
  });
  useRoutePolyline(map, routeLine.data, routeAccentColor);
  useBusMarkers({
    map,
    buses: busLocations.data,
    stationsById,
    routeName: detailRoute?.name ?? selectedRoute?.routeName ?? '',
  });

  const controlError =
    location.errorMessage ?? (nearbyStations.isError ? '근처 정류장을 불러오지 못했습니다.' : null);
  const showPermissionWarning = location.status === 'denied' && Boolean(location.errorMessage);
  const showHomeHint = showStationHint && map !== null && canShowStations && !controlError;

  return (
    <main className="relative h-full min-h-0 min-w-0 overflow-hidden bg-muted" id="panel-map">
      <div ref={containerRef} className="h-full w-full" aria-label="버스 정류장 지도" />

      {showHomeHint && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex justify-center">
          <FloatingHint icon={<Hand />}>
            지도에서 정류장을 선택하거나 상단에서 검색해 보세요
          </FloatingHint>
        </div>
      )}

      {/* 데스크톱은 상단 중앙을 검색바가 쓰므로, 노선 오버레이를 좌측 패널 너머 지도 하단으로 뺀다. */}
      {selectedRoute && (
        <div className="pointer-events-none absolute left-4 top-4 z-10 lg:top-auto lg:bottom-4 lg:left-[calc(var(--details-panel)+2rem)]">
          <RouteOverlayPanel
            route={selectedRoute}
            busCount={busLocations.data?.length ?? 0}
            isLoading={busLocations.isLoading}
            isError={busLocations.isError}
            onClear={clearRoute}
          />
        </div>
      )}

      <div className="absolute right-4 bottom-4 z-10 flex max-w-72 flex-col-reverse items-end gap-2">
        <CurrentLocationButton
          status={location.status}
          isCentered={isLocationCentered}
          onRequest={location.requestLocation}
        />

        {controlError && (
          <p
            className={`rounded-lg px-3 py-2 text-xs shadow ${showPermissionWarning ? 'bg-warning-muted text-warning-muted-foreground' : 'bg-card text-danger'}`}
            role="alert"
          >
            {controlError}
          </p>
        )}

        {nearbyStations.isFetching && (
          <p
            className="rounded-lg bg-card px-3 py-2 text-xs text-muted-foreground shadow"
            role="status"
          >
            근처 정류장을 찾고 있습니다.
          </p>
        )}

        {!canShowStations && (
          <p
            className="rounded-lg bg-card px-3 py-2 text-xs text-muted-foreground shadow"
            role="status"
          >
            지도를 확대하면 정류장이 표시됩니다.
          </p>
        )}
      </div>

      {mapError && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center bg-muted px-6 text-center text-sm text-muted-foreground"
          role="alert"
        >
          {mapError}
        </div>
      )}
    </main>
  );
}
