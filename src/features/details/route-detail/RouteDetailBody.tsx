import type { UseQueryResult } from '@tanstack/react-query';
import { Button } from '@shared/components/ui/Button';
import { LoadingMask } from '@shared/components/ui/LoadingMask';
import type { RouteInfo, RouteStation } from '@shared/types/bus';
import { RouteStationDetails } from './RouteStationDetails';

type RouteDetailBodyProps = {
  routeInfo: UseQueryResult<RouteInfo | null>;
  stations: UseQueryResult<RouteStation[]>;
  boardingStop?: Pick<RouteStation, 'id' | 'sequence'>;
  onStationSelect: (station: RouteStation) => void;
};

export function RouteDetailBody({
  routeInfo,
  stations,
  boardingStop,
  onStationSelect,
}: RouteDetailBodyProps) {
  if (routeInfo.isPending || (routeInfo.data && stations.isPending)) {
    return <LoadingMask variant="section" />;
  }

  if (routeInfo.isLoadingError) {
    return (
      <RouteLoadError onRetry={() => routeInfo.refetch()}>
        노선 정보를 불러오지 못했어요.
      </RouteLoadError>
    );
  }

  if (!routeInfo.data) return null;

  if (stations.isLoadingError) {
    return (
      <RouteLoadError onRetry={() => stations.refetch()}>
        경유 정류장을 불러오지 못했어요.
      </RouteLoadError>
    );
  }

  if (!stations.data?.length) {
    return (
      <p className="p-2 text-sm text-muted-foreground" role="status">
        경유 정류장 정보 없음
      </p>
    );
  }

  return (
    <RouteStationDetails
      id="route-stops"
      layout="panel"
      stations={stations.data}
      boardingStop={boardingStop}
      isLoading={false}
      routeTypeCode={routeInfo.data.typeCode}
      onStationSelect={onStationSelect}
    />
  );
}

function RouteLoadError({ children, onRetry }: { children: string; onRetry: () => void }) {
  return (
    <div className="p-2 text-sm text-muted-foreground">
      <p role="status">{children}</p>
      <Button variant="link" size="xs" onClick={onRetry}>
        다시 불러오기
      </Button>
    </div>
  );
}
