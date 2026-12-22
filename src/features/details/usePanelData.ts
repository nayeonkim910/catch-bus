import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { isBusId } from '@features/selection/paths';
import { routeInfoQueryOptions, stationArrivalsQueryOptions } from '@lib/busQueries';
import type { BusArrival, BusStation, RouteInfo } from '@shared/types/bus';

export type PanelDataInput = {
  favoriteCount: number;
  routeId?: string;
  station?: BusStation;
  onRetryStation?: () => void;
};

export type RoutePanelData = {
  kind: 'route';
  routeId: string;
  routeInfo: UseQueryResult<RouteInfo | null>;
};

export type StationPanelData = {
  kind: 'station';
  station?: BusStation;
  onRetryStation?: () => void;
  arrivals: UseQueryResult<BusArrival[]>;
  refreshArrivals: () => void;
};

export type PanelData = RoutePanelData | StationPanelData | { kind: 'favorites'; count: number };

export function usePanelData({
  isFavoritesView,
  favoriteCount,
  routeId,
  station,
  onRetryStation,
}: PanelDataInput & { isFavoritesView: boolean }): PanelData | null {
  const validRoute = isBusId(routeId);
  const shouldFetchRoute = !isFavoritesView && validRoute;
  const shouldFetchArrivals = !isFavoritesView && !routeId && station !== undefined;
  const routeInfo = useQuery({
    ...routeInfoQueryOptions(shouldFetchRoute ? routeId : ''),
    enabled: shouldFetchRoute,
  });
  const arrivals = useQuery({
    ...stationArrivalsQueryOptions(shouldFetchArrivals ? station.id : ''),
    enabled: shouldFetchArrivals,
  });

  if (isFavoritesView) return { kind: 'favorites', count: favoriteCount };
  if (routeId) {
    if (!validRoute || routeInfo.data === null) return null;
    return { kind: 'route', routeId, routeInfo };
  }

  return {
    kind: 'station',
    station,
    onRetryStation,
    arrivals,
    refreshArrivals: () => void arrivals.refetch(),
  };
}
