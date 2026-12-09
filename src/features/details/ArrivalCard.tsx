import { useId, useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown, Star } from 'lucide-react';
import { Button } from '@shared/components/ui/Button';
import { RouteBadge } from '@features/routes/RouteBadge';
import type { BusArrival, BusStation } from '@shared/types/bus';
import { useFavorites } from '@features/favorites/useFavorites';
import { useRouteStationData } from '@features/routes/useRouteStationData';
import { routePath } from '@features/selection/paths';
import { ArrivalHero } from './ArrivalHero';
import { RouteStationDetails } from './RouteStationDetails';

type ArrivalCardProps = {
  station: BusStation;
  arrival: BusArrival;
  stationLabel?: string;
};

export function ArrivalCard({ station, arrival, stationLabel }: ArrivalCardProps) {
  // 즐겨찾기 상태는 store에서 직접 구독하며 favorites 변경 시 리렌더되어 별표 반영함.
  const { isFavorite, toggle } = useFavorites();
  const isFavorited = isFavorite(station.id, arrival.routeId);
  const [isRouteExpanded, setIsRouteExpanded] = useState(false);
  const routeDetailsId = useId();
  const arrivalInfoId = useId();
  const routeStationData = useRouteStationData(
    arrival.routeId,
    arrival.stationId,
    arrival.stationOrder,
    isRouteExpanded,
  );

  return (
    <div className="rounded-xl border-2 border-border bg-card shadow-sm transition-[border-color,box-shadow] hover:border-primary/60 hover:shadow-lg">
      <article className="relative flex min-h-36 flex-col rounded-xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <ArrivalRouteLink
              route={arrival}
              stationId={station.id}
              arrivalInfoId={arrivalInfoId}
            />
            <span className="truncate text-sm font-semibold text-foreground">
              {arrival.destinationName} 방면
            </span>
          </div>
          <Button
            variant={isFavorited ? 'primary' : 'secondary'}
            size="icon"
            className="relative z-10 size-8 shrink-0"
            aria-label={`${arrival.routeName}번 즐겨찾기 ${isFavorited ? '삭제' : '추가'}`}
            aria-pressed={isFavorited}
            onClick={() => toggle(station, arrival)}
          >
            <Star className="size-5 shrink-0" fill={isFavorited ? 'currentColor' : 'none'} />
          </Button>
        </div>
        {stationLabel && (
          <p className="mt-1 truncate text-xs font-medium text-muted-foreground">{stationLabel}</p>
        )}

        <ArrivalHero id={arrivalInfoId} arrival={arrival} />
        <div className="mt-auto flex justify-end pt-2">
          <Button
            variant="link"
            size="xs"
            className="relative z-10 shrink-0"
            aria-expanded={isRouteExpanded}
            aria-controls={routeDetailsId}
            onClick={() => setIsRouteExpanded((expanded) => !expanded)}
          >
            상세 노선
            <ChevronDown
              className={`size-3.5 transition-transform ${isRouteExpanded ? 'rotate-180' : ''}`}
            />
          </Button>
        </div>
      </article>

      {isRouteExpanded && (
        <div className="px-4 pb-4">
          <RouteStationDetails
            id={routeDetailsId}
            stations={routeStationData.data?.stations}
            boardingStop={{ id: arrival.stationId, sequence: arrival.stationOrder }}
            currentStationSequence={arrival.first?.currentStationSequence}
            routeTypeCode={arrival.routeTypeCode}
            isLoading={routeStationData.isLoading}
          />
        </div>
      )}
    </div>
  );
}

type ArrivalRouteLinkProps = {
  route: Pick<BusArrival, 'routeId' | 'routeName' | 'routeTypeCode' | 'stationOrder'>;
  stationId: string;
  arrivalInfoId?: string;
};

export function ArrivalRouteLink({ route, stationId, arrivalInfoId }: ArrivalRouteLinkProps) {
  return (
    <Link
      to={routePath(route.routeId)}
      state={{
        fromApp: true,
        boardingStop: { stationId, stationOrder: route.stationOrder },
      }}
      aria-label={`${route.routeName}번 노선 상세`}
      aria-describedby={arrivalInfoId}
      className="shrink-0 rounded-md after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-ring"
    >
      <RouteBadge routeName={route.routeName} routeTypeCode={route.routeTypeCode} />
    </Link>
  );
}
