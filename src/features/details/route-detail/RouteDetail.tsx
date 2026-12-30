import { useLocation, useNavigate, useOutletContext } from 'react-router';
import { useRouteStations } from '@features/routes/useRouteStations';
import { routePath } from '@features/selection/paths';
import type { BusArrival, RouteStation } from '@shared/types/bus';
import { RouteDetailBody } from './RouteDetailBody';
import type { RoutePanelData } from '../usePanelData';

export function RouteDetail() {
  const { routeId, routeInfo } = useOutletContext<RoutePanelData>();
  const { state } = useLocation();
  const boarding: Pick<BusArrival, 'stationId' | 'stationOrder'> | undefined = state?.boardingStop;
  const stations = useRouteStations(routeId);
  const navigate = useNavigate();

  // 선택은 방문 기록을 늘리지 않고 현재 기록의 값만 바꾼다. 뒤로가기로 돌아오면 선택이 그대로 남는다.
  function selectStation(station: RouteStation) {
    navigate(routePath(routeId), {
      replace: true,
      state: {
        ...state,
        boardingStop: { stationId: station.id, stationOrder: station.sequence },
      },
    });
  }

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
        onStationSelect={selectStation}
      />
    </section>
  );
}
