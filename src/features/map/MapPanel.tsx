import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, type RefObject } from 'react';
import { Hand, Star } from 'lucide-react';
import { useLocation, useParams } from 'react-router';
import { getRouteTheme } from '@shared/utils/routeTheme';
import { useSelectionStore } from '@features/selection/selectionStore';
import { isBusId } from '@features/selection/paths';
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
import { useRouteStations } from './useRouteStations';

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
  const { stationId } = useParams();
  const selectMarker = useCallback(
    (markerStation: BusStation) => {
      if (markerStation.id !== stationId) selectStation(markerStation);
    },
    [selectStation, stationId],
  );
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
  // 정류장 마커는 항상 유지되고, 아래 노선 오버레이(선·차량)만 선택에 따라 얹혔다 사라진다.
  useStationMarkers({
    map,
    stations: visibleStations,
    selectedStationId: selectedStation?.id ?? null,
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
        <div aria-hidden className="absolute inset-x-0 top-0 bottom-(--sheet-peek) z-0 bg-muted lg:bottom-0" />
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
