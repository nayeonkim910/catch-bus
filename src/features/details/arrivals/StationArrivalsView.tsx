import { useOutletContext } from 'react-router';
import { LoadingMask } from '@shared/components/ui/LoadingMask';
import { Button } from '@shared/components/ui/Button';
import type { StationPanelData } from '../usePanelData';
import { ArrivalList } from './ArrivalList';
import { ArrivalListSkeleton } from './ArrivalListSkeleton';

export function StationArrivalsView() {
  const { station, onRetryStation, arrivals, refreshArrivals } =
    useOutletContext<StationPanelData>();
  if (onRetryStation) {
    return (
      <div className="m-auto p-4 text-center">
        <p role="status">정류장 정보를 가져오지 못했어요</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetryStation}>
          다시 불러오기
        </Button>
      </div>
    );
  }
  if (!station) {
    return (
      <div className="grid flex-1 place-items-center" aria-busy="true">
        <LoadingMask variant="section" />
      </div>
    );
  }
  return (
    <section className="hover-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-5 lg:px-5 lg:py-4">
      {arrivals.isPending ? (
        <ArrivalListSkeleton />
      ) : arrivals.isLoadingError ? (
        <ArrivalError onRetry={refreshArrivals} />
      ) : arrivals.data?.length ? (
        <ArrivalList station={station} arrivals={arrivals.data} />
      ) : (
        <p
          className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground"
          role="status"
        >
          도착 정보 없음
        </p>
      )}
    </section>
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
