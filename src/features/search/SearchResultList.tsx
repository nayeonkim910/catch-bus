import { LoadingMask } from '@shared/components/ui/LoadingMask';
import type { BusStation, RouteSummary } from '@shared/types/bus';
import { RouteSearchResultList } from './RouteSearchResultList';
import { StationSearchResultList } from './StationSearchResultList';

type SearchResultListProps = {
  id: string;
  routes: RouteSummary[];
  stations: BusStation[];
  isLoading: boolean;
  isError: boolean;
  onSelectRoute: (route: RouteSummary) => void;
  onSelectStation: (station: BusStation) => void;
};

export function SearchResultList({
  id,
  routes,
  stations,
  isLoading,
  isError,
  onSelectRoute,
  onSelectStation,
}: SearchResultListProps) {
  const hasRoutes = routes.length > 0;
  const hasStations = stations.length > 0;
  const hasResults = hasRoutes || hasStations;

  return (
    <div
      className="absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-[min(420px,60vh)] overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-xl"
      id={id}
      aria-busy={isLoading}
    >
      {hasRoutes && <RouteSearchResultList routes={routes} onSelect={onSelectRoute} />}
      {hasStations && <StationSearchResultList stations={stations} onSelect={onSelectStation} />}
      {isLoading &&
        (hasResults ? <LoadingMask className="h-8" /> : <LoadingMask variant="section" />)}
      {isError && (
        <p role="status" className="px-3 py-1 text-sm text-muted-foreground">
          {hasResults
            ? '일부 검색 결과를 불러오지 못했습니다.'
            : '검색 결과를 불러오지 못했습니다.'}
        </p>
      )}
      {!isLoading && !isError && !hasResults && (
        <p role="status" className="p-3 text-center text-sm text-muted-foreground">
          검색 결과가 없습니다.
        </p>
      )}
    </div>
  );
}
