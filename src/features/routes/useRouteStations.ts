import { useQuery } from '@tanstack/react-query';
import { routeStationsQueryOptions } from '@lib/busQueries';

/**
 * 지도와 노선 상세에서 사용하는 경유 정류장 목록. 도착 카드와 노선별 조회 캐시를 공유한다.
 */
export function useRouteStations(routeId: string | null) {
  return useQuery({
    ...routeStationsQueryOptions(routeId ?? ''),
    enabled: routeId !== null,
    select: (response) => response.data.stations,
  });
}
