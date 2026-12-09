import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { useRouteStations } from '@features/map/useRouteStations';
import { isBusId } from '@features/selection/paths';
import { routeInfoQueryOptions } from '@lib/busQueries';
import type { BusArrival } from '@shared/types/bus';
import { RouteDetailBody } from './RouteDetailBody';
import { RouteDetailHeader } from './RouteDetailHeader';

export function RouteDetail() {
  const { routeId } = useParams<'routeId'>();
  const { state } = useLocation();
  const boarding: Pick<BusArrival, 'stationId' | 'stationOrder'> | undefined = state?.boardingStop;
  const navigate = useNavigate();
  const validRouteId = isBusId(routeId);
  const routeInfo = useQuery({
    ...routeInfoQueryOptions(routeId ?? ''),
    enabled: validRouteId,
  });
  const stations = useRouteStations(validRouteId ? routeId : null);

  if (!validRouteId || routeInfo.data === null) return <Navigate to="/" replace />;

  function goBack() {
    if (state?.fromApp === true) {
      void navigate(-1);
      return;
    }
    void navigate('/', { replace: true });
  }

  return (
    <section
      className="flex min-h-0 flex-1 flex-col gap-2 bg-background px-3 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:gap-3 sm:p-4"
      aria-label="노선 상세"
      aria-busy={routeInfo.isPending}
    >
      <RouteDetailHeader info={routeInfo.data} onBack={goBack} />
      <RouteDetailBody
        routeInfo={routeInfo}
        stations={stations}
        boardingStop={boarding && { id: boarding.stationId, sequence: boarding.stationOrder }}
      />
    </section>
  );
}
