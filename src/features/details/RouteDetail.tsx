import { useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useRouteStations } from '@features/map/useRouteStations';
import { isBusId } from '@features/selection/paths';
import { routeInfoQueryOptions } from '@lib/busQueries';
import { RouteDetailBody } from './RouteDetailBody';
import { RouteDetailHeader } from './RouteDetailHeader';

export function RouteDetail() {
  const { routeId } = useParams<'routeId'>();
  const navigate = useNavigate();
  const validRouteId = isBusId(routeId);
  const routeInfo = useQuery({
    ...routeInfoQueryOptions(routeId ?? ''),
    enabled: validRouteId,
  });
  const stations = useRouteStations(validRouteId ? routeId : null);

  if (!validRouteId || routeInfo.data === null) return <Navigate to="/" replace />;

  return (
    <section
      className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-background px-3 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:gap-3 sm:p-4"
      aria-label="노선 상세"
      aria-busy={routeInfo.isPending}
    >
      <RouteDetailHeader
        info={routeInfo.data}
        onBack={() => void navigate('/', { replace: true })}
      />
      <RouteDetailBody routeInfo={routeInfo} stations={stations} />
    </section>
  );
}
