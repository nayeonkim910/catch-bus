import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, type RefObject } from 'react';
import { Hand, Star } from 'lucide-react';
import { useLocation } from 'react-router';
import { getRouteTheme } from '@shared/utils/routeTheme';
import { useSelectionStore } from '@features/selection/selectionStore';
import { isBusId } from '@features/selection/paths';
import { useSelectRouteStop } from '@features/selection/useSelectRouteStop';
import { useSelectStation } from '@features/selection/useSelectStation';
import { routeInfoQueryOptions, stationInfoQueryOptions } from '@lib/busQueries';
import type { BusArrival, BusStation } from '@shared/types/bus';
import { CurrentLocationButton } from './CurrentLocationButton';
import { FloatingHint } from './FloatingHint';
import { MapStatusHint, type MapControlError } from './MapStatusHint';
import { useBusLocations } from './useBusLocations';
import { useBusMarkers } from './useBusMarkers';
import { useCurrentLocation } from './useCurrentLocation';
import { useKakaoMap } from './useKakaoMap';
import { useCurrentLocationMarker, useStationMarkers } from './useMapMarkers';
import { useNearbyStations } from './useNearbyStations';
import { useRouteLine } from './useRouteLine';
import { useRouteMapViewport } from './useRouteMapViewport';
import { useRoutePolyline } from './useRoutePolyline';
import { useRouteStations } from '@features/routes/useRouteStations';

type MapPanelProps = {
  showStationHint: boolean;
  showEmptyFavoritesHint: boolean;
  onDismissFavoriteHint: () => void;
  station: BusStation | null;
  detailRouteId?: string;
  detailsPanelRef: RefObject<HTMLElement | null>;
};

export function MapPanel({
  showStationHint,
  showEmptyFavoritesHint,
  onDismissFavoriteHint,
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
  const { data: detailRoute } = useQuery({
    ...routeInfoQueryOptions(detailRouteId ?? ''),
    enabled: validDetailRoute,
  });
  const selectStation = useSelectStation();
  const selectRouteStop = useSelectRouteStop();
  const routeId = detailRoute?.id ?? null;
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
  useEffect(() => {
    if (!map || !showEmptyFavoritesHint) return;
    kakao.maps.event.addListener(map, 'dragstart', onDismissFavoriteHint);
    return () => kakao.maps.event.removeListener(map, 'dragstart', onDismissFavoriteHint);
  }, [map, showEmptyFavoritesHint, onDismissFavoriteHint]);
  // 노선 화면은 경유 정류장만 표시하므로 주변 정류장을 조회하지 않는다.
  const nearbyStations = useNearbyStations(
    canShowStations && !validDetailRoute ? searchCenter : null,
  );

  // 차량 위치의 stationId로 경유 정류장의 좌표를 찾는다. 같은 정류장을 두 번 지나면 순번이 늦은 쪽이 남는다.
  const stationsById = useMemo(() => {
    if (!routeStations.data) return null;
    return new Map(routeStations.data.map((routeStation) => [routeStation.id, routeStation]));
  }, [routeStations.data]);

  const selectedStationId = selectedStation?.id ?? null;
  const selectMarker = useCallback(
    (markerStation: BusStation) => {
      if (markerStation.id === selectedStationId) return;
      if (!validDetailRoute) {
        selectStation(markerStation);
        return;
      }
      // 노선 화면의 핀은 정류장 화면으로 보내지 않는다.
      const routeStop = stationsById?.get(markerStation.id);
      if (routeStop) selectRouteStop(routeStop);
    },
    [selectedStationId, validDetailRoute, stationsById, selectRouteStop, selectStation],
  );

  const visibleStations = useMemo(() => {
    // 같은 정류장을 두 번 지나는 노선도 핀은 하나만 그린다.
    const sourceStations = validDetailRoute
      ? stationsById && [...stationsById.values()]
      : nearbyStations.data;
    const stations = canShowStations ? (sourceStations ?? []) : [];

    // 조회가 로딩·실패 상태여도 사용자가 선택한 정류장은 지도에 유지한다.
    if (!selectedStation) return stations;

    return stations.some((visibleStation) => visibleStation.id === selectedStation.id)
      ? stations
      : [...stations, selectedStation];
  }, [canShowStations, validDetailRoute, stationsById, nearbyStations.data, selectedStation]);

  const routeAccentColor = getRouteTheme(detailRoute?.typeCode).accentColor;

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
  useStationMarkers({
    map,
    stations: visibleStations,
    selectedStationId,
    onStationSelect: selectMarker,
  });
  useRoutePolyline(map, routeLine.data, routeAccentColor);
  useBusMarkers({
    map,
    buses: busLocations.data,
    stationsById,
    routeName: detailRoute?.name ?? '',
  });

  let controlError: MapControlError | null = null;
  if (location.errorMessage) {
    controlError = {
      message: location.errorMessage,
      tone: location.status === 'denied' ? 'warning' : 'danger',
    };
  } else if (nearbyStations.isError) {
    controlError = { message: '근처 정류장을 불러오지 못했습니다.', tone: 'danger' };
  }
  const showHomeHint = showStationHint && map !== null && canShowStations && !controlError;

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col" id="panel-map">
      <div
        ref={containerRef}
        className="absolute inset-x-0 top-0 bottom-(--sheet-peek) z-0 bg-muted lg:bottom-0"
        aria-label="버스 정류장 지도"
      />

      {mapError && (
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 bottom-(--sheet-peek) z-0 bg-muted lg:bottom-0"
        />
      )}

      <div className="pointer-events-none relative min-h-0 flex-1">
        {(showHomeHint || showEmptyFavoritesHint) && (
          <div className="absolute inset-x-4 bottom-4 z-10 flex justify-center">
            <FloatingHint
              icon={showEmptyFavoritesHint ? <Star /> : <Hand />}
              role={showEmptyFavoritesHint ? 'status' : undefined}
            >
              {showEmptyFavoritesHint
                ? '도착 목록에서 버스 옆 별표를 눌러 즐겨찾기에 추가해 보세요'
                : '지도에서 정류장을 선택하거나 상단에서 검색해 보세요'}
            </FloatingHint>
          </div>
        )}

        <MapStatusHint
          mapError={mapError}
          controlError={controlError}
          canShowStations={canShowStations}
          isFetchingStations={nearbyStations.isFetching}
        />

        {!mapError && (
          <div className="pointer-events-auto absolute right-4 bottom-3 z-10 lg:bottom-4">
            <CurrentLocationButton
              status={location.status}
              isCentered={isLocationCentered}
              onRequest={location.requestLocation}
            />
          </div>
        )}
      </div>
    </main>
  );
}
