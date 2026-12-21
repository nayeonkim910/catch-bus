import { Button } from '@shared/components/ui/Button';
import type { BusStation } from '@shared/types/bus';
import { ArrivalList } from './ArrivalList';
import { ArrivalListSkeleton } from './ArrivalListSkeleton';
import { DetailsPanelHeader } from './DetailsPanelHeader';
import { useStationArrivals } from './useStationArrivals';

type StationArrivalsPanelProps = {
  station: BusStation;
  onClose: () => void;
};

/** 선택한 정류장의 도착 정보를 조회하며, 즐겨찾기와 정류장별 캐시를 공유한다. */
export function StationArrivalsPanel({ station, onClose }: StationArrivalsPanelProps) {
  const {
    data: arrivals,
    dataUpdatedAt,
    isPending,
    isLoadingError,
    isFetching,
    refetch,
  } = useStationArrivals(station.id);

  function refreshArrivals() {
    void refetch();
  }

  return (
    <>
      <DetailsPanelHeader
        station={station}
        updatedAt={dataUpdatedAt}
        isFetching={isFetching}
        onRefresh={refreshArrivals}
        onClose={onClose}
      />
      <section className="hover-scrollbar min-h-0 flex-1 overflow-y-auto border-t border-border/70 p-4 sm:p-5 lg:px-5 lg:py-4">
        {isPending ? (
          <ArrivalListSkeleton />
        ) : isLoadingError ? (
          <ArrivalError onRetry={refreshArrivals} />
        ) : arrivals?.length ? (
          <ArrivalList station={station} arrivals={arrivals} />
        ) : (
          <p
            className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground"
            role="status"
          >
            도착 정보 없음
          </p>
        )}
      </section>
    </>
  );
}

function ArrivalError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 text-center">
      <p className="text-sm text-muted-foreground" role="status">
        도착 정보를 확인할 수 없어요
      </p>
      <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}
