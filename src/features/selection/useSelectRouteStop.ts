import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { RouteStation } from '@shared/types/bus';

/**
 * 노선 화면에서 경유 정류장을 선택한다. 방문 기록을 늘리지 않고 현재 기록의 값만 바꾸므로
 * 뒤로가기로 돌아오면 선택이 그대로 남는다.
 */
export function useSelectRouteStop() {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(
    (station: RouteStation) =>
      navigate(location, {
        replace: true,
        state: {
          ...location.state,
          boardingStop: { stationId: station.id, stationOrder: station.sequence },
        },
      }),
    [navigate, location],
  );
}
