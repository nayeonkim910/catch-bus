import { useQueries, type UseQueryResult } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { stationArrivalsQueryOptions } from '@lib/busQueries';
import type { BusArrival, Favorite } from '@shared/types/bus';
import { getFavoriteId } from './favorite';

export type FavoriteArrivalEntry = {
  /** 즐겨찾기의 정류장·노선에 해당하는 도착정보. 아직 없거나 운행 정보가 없으면 undefined. */
  arrival: BusArrival | undefined;
  /** 해당 정류장의 첫 도착정보 요청이 진행 중인지. */
  isLoading: boolean;
  /** 해당 정류장 도착정보 조회가 실패했는지. */
  isError: boolean;
};

export type FavoriteArrivals = {
  getEntry: (favorite: Favorite) => FavoriteArrivalEntry;
};

type StationArrivalsResult = UseQueryResult<BusArrival[]>;

/**
 * 정류장별 조회 결과를 즐겨찾기 단위로 색인해, getEntry로 각 즐겨찾기의 도착정보·상태를 O(1)로 얻게 한다.
 * 순수 함수. 앱은 useFavoriteArrivals 훅만 쓰며, export는 단위 테스트용이다.
 */
export function buildFavoriteArrivals(
  stationIds: string[],
  results: StationArrivalsResult[],
): FavoriteArrivals {
  // 도착정보는 노선 단위, 로딩·에러는 정류장 단위라 맵을 둘로 나눈다.
  const arrivalByFavoriteId = new Map<string, BusArrival>();
  const statusByStation = new Map<string, StationArrivalsResult>();

  results.forEach((result, index) => {
    statusByStation.set(stationIds[index], result);
    for (const arrival of result.data ?? []) {
      arrivalByFavoriteId.set(
        `${getFavoriteId(arrival.stationId, arrival.routeId)}:${arrival.stationOrder}`,
        arrival,
      );
    }
  });

  return {
    getEntry: (favorite) => {
      const status = statusByStation.get(favorite.station.id);
      return {
        arrival: arrivalByFavoriteId.get(`${favorite.id}:${favorite.stationOrder}`),
        isLoading: status?.isLoading ?? false,
        isError: status?.isError ?? false,
      };
    },
  };
}

/**
 * 즐겨찾기 목록의 도착정보를 정류장 단위로 조회한다.
 * 같은 정류장에 저장한 여러 노선은 하나의 도착정보 쿼리를 공유한다.
 */
export function useFavoriteArrivals(favorites: Favorite[]): FavoriteArrivals {
  const stationIds = useMemo(
    () => [...new Set(favorites.map((favorite) => favorite.station.id))],
    [favorites],
  );

  const combine = useCallback(
    (results: StationArrivalsResult[]) => buildFavoriteArrivals(stationIds, results),
    [stationIds],
  );

  return useQueries({
    queries: stationIds.map((stationId) => stationArrivalsQueryOptions(stationId)),
    combine,
  });
}
