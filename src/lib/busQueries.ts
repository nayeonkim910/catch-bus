import { queryOptions } from '@tanstack/react-query';
import {
  getBusLocations,
  getRouteInfo,
  getRouteLine,
  getRouteStations,
  getStationArrivals,
  getStationInfo,
  isNotFound,
  searchBusRoutes,
  searchStations,
} from './busApi';

const STATION_ARRIVALS_STALE_TIME_MS = 30 * 1000;
const STATION_ARRIVALS_REFETCH_INTERVAL_MS = 30 * 1000;
// 노선 형상·경유 정류장은 거의 바뀌지 않으므로 길게 캐시한다.
const ROUTE_STATIC_STALE_TIME_MS = 24 * 60 * 60 * 1000;
// 실시간 차량 위치는 자주 바뀌므로 짧게 잡는다.
const BUS_LOCATIONS_STALE_TIME_MS = 10 * 1000;
// 같은 검색어 결과는 자주 바뀌지 않으므로 5분간 캐시한다.
const STATION_SEARCH_STALE_TIME_MS = 5 * 60 * 1000;

/**
 * 정류장 도착정보 조회를 위한 재사용 가능한 TanStack Query 옵션.
 *
 * 선택 정류장 상세와 즐겨찾기는 `stationId`별 캐시를 공유한다.
 * 화면을 보는 동안 30초마다 갱신하고, 백그라운드에서는 주기 요청을 멈춘다.
 */
export function stationArrivalsQueryOptions(stationId: string) {
  return queryOptions({
    queryKey: ['station-arrivals', stationId],
    queryFn: ({ signal }) => getStationArrivals(stationId, signal),
    staleTime: STATION_ARRIVALS_STALE_TIME_MS,
    refetchInterval: STATION_ARRIVALS_REFETCH_INTERVAL_MS,
    select: (response) => response.data.arrivals,
  });
}

export function stationInfoQueryOptions(stationId: string) {
  return queryOptions({
    queryKey: ['station-info', stationId],
    queryFn: async ({ signal }) => (await getStationInfo(stationId, signal)).data.station,
    staleTime: ROUTE_STATIC_STALE_TIME_MS,
    gcTime: ROUTE_STATIC_STALE_TIME_MS,
    retry: (failureCount, error) => failureCount < 1 && !isNotFound(error),
  });
}
export function routeInfoQueryOptions(routeId: string) {
  return queryOptions({
    queryKey: ['route-info', routeId],
    queryFn: ({ signal }) => getRouteInfo(routeId, signal),
    staleTime: ROUTE_STATIC_STALE_TIME_MS,
    gcTime: ROUTE_STATIC_STALE_TIME_MS,
    select: (response) => response.data.route,
  });
}

export function routeStationsQueryOptions(routeId: string) {
  return queryOptions({
    queryKey: ['route-stations', routeId],
    queryFn: ({ signal }) => getRouteStations(routeId, signal),
    staleTime: ROUTE_STATIC_STALE_TIME_MS,
    gcTime: ROUTE_STATIC_STALE_TIME_MS,
  });
}

/** 노선 형상(폴리라인 좌표) 조회용 옵션. */
export function routeLineQueryOptions(routeId: string) {
  return queryOptions({
    queryKey: ['route-line', routeId],
    queryFn: ({ signal }) => getRouteLine(routeId, signal),
    staleTime: ROUTE_STATIC_STALE_TIME_MS,
    gcTime: ROUTE_STATIC_STALE_TIME_MS,
    select: (response) => response.data.points,
  });
}

/**
 * 실시간 차량 위치 조회용 옵션.
 *
 * retry는 앱 기본값(QueryProvider의 retry: 1)을 그대로 상속한다. 8초 타임아웃이 붙은 뒤로
 * 재시도 1회당 대기가 커졌고, 이 쿼리는 20초 폴링(useBusLocations)이 뒤를 받쳐 연속 실패도
 * 다음 주기에 재시도되므로, 단발 복구만 노리는 기본값 1로 충분하다.
 */
export function busLocationsQueryOptions(routeId: string) {
  return queryOptions({
    queryKey: ['bus-locations', routeId],
    queryFn: ({ signal }) => getBusLocations(routeId, signal),
    staleTime: BUS_LOCATIONS_STALE_TIME_MS,
    select: (response) => response.data.locations,
  });
}

/**
 * 정류장 이름 검색 조회용 옵션.
 *
 * 제출된 검색어를 queryKey로 삼아, 같은 검색어를 다시 검색하면 캐시를 재사용한다.
 */
export function searchStationsQueryOptions(query: string) {
  return queryOptions({
    queryKey: ['station-search', query],
    queryFn: ({ signal }) => searchStations(query, signal),
    staleTime: STATION_SEARCH_STALE_TIME_MS,
    select: (response) => response.data.stations,
  });
}

export function searchRoutesQueryOptions(query: string) {
  return queryOptions({
    queryKey: ['route-search', query],
    queryFn: ({ signal }) => searchBusRoutes(query, signal),
    staleTime: STATION_SEARCH_STALE_TIME_MS,
    select: (response) => response.data.routes,
  });
}
