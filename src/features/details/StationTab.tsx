import type { UseQueryResult } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@shared/components/ui/Button';
import { EmptyState } from '@shared/components/ui/EmptyState';
import type { BusStation } from '@shared/types/bus';
import { StationArrivalsPanel } from './StationArrivalsPanel';

export function StationTab({ query }: { query: UseQueryResult<BusStation> | null }) {
  if (!query) {
    return (
      <EmptyState
        title="정류장을 선택해 주세요"
        description="지도에서 정류장 마커를 선택하거나 상단 검색창에서 검색할 수 있습니다."
      />
    );
  }
  if (query.isPending) {
    return (
      <div className="grid flex-1 place-items-center" aria-busy="true">
        <LoaderCircle className="size-6 animate-spin text-primary" aria-hidden />
      </div>
    );
  }
  if (query.isLoadingError) {
    return (
      <div className="m-auto p-4 text-center">
        <p role="status">정류장 정보를 가져오지 못했어요</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => void query.refetch()}>
          다시 불러오기
        </Button>
      </div>
    );
  }
  return <StationArrivalsPanel station={query.data} />;
}
