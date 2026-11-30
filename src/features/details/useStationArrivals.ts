import { useQuery } from '@tanstack/react-query';
import { stationArrivalsQueryOptions } from '@lib/busQueries';

/** 정류장을 선택한 동안 공통 도착정보 쿼리를 구독한다. */
export function useStationArrivals(stationId: string | null) {
  return useQuery({
    ...stationArrivalsQueryOptions(stationId ?? ''),
    enabled: stationId !== null,
  });
}
