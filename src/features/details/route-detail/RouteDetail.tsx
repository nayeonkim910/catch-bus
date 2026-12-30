import { useLocation, useOutletContext } from 'react-router';
import { useRouteStations } from '@features/routes/useRouteStations';
import { useSelectRouteStop } from '@features/selection/useSelectRouteStop';
import type { BusArrival } from '@shared/types/bus';
import { RouteDetailBody } from './RouteDetailBody';
import type { RoutePanelData } from '../usePanelData';

export function RouteDetail() {
  const { routeId, routeInfo } = useOutletContext<RoutePanelData>();
  const { state } = useLocation();
  const boarding: Pick<BusArrival, 'stationId' | 'stationOrder'> | undefined = state?.boardingStop;
  const stations = useRouteStations(routeId);
  const selectRouteStop = useSelectRouteStop();

  return (
    <section
      className="flex min-h-0 flex-1 flex-col bg-background px-3 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4"
      aria-label="노선 상세"
      aria-busy={routeInfo.isPending}
    >
      <RouteDetailBody
        routeInfo={routeInfo}
        stations={stations}
        boardingStop={boarding && { id: boarding.stationId, sequence: boarding.stationOrder }}
        onStationSelect={selectRouteStop}
      />
    </section>
  );
}
