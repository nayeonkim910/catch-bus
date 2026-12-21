import type { UseQueryResult } from '@tanstack/react-query';
import { useOutletContext } from 'react-router';
import { Button } from '@shared/components/ui/Button';
import { LoadingMask } from '@shared/components/ui/LoadingMask';
import { EmptyState } from '@shared/components/ui/EmptyState';
import type { BusStation } from '@shared/types/bus';
import { PanelCloseButton } from './PanelCloseButton';
import { StationArrivalsPanel } from './StationArrivalsPanel';

export type DetailsOutletContext = {
  stationQuery: UseQueryResult<BusStation> | null;
  onClose: () => void;
};

export function DetailsContent() {
  const { stationQuery: query, onClose } = useOutletContext<DetailsOutletContext>();
  if (!query) {
    return (
      <EmptyState
        title="정류장을 선택해 주세요"
        description="지도에서 정류장 마커를 선택하거나 상단 검색창에서 검색할 수 있습니다."
      />
    );
  }
  if (query.isPending || query.isLoadingError) {
    return (
      <>
        <div className="flex justify-end px-3.5 py-3">
          <PanelCloseButton label="정류장 상세 닫기" onClose={onClose} />
        </div>
        {query.isPending ? (
          <div className="grid flex-1 place-items-center" aria-busy="true">
            <LoadingMask variant="section" />
          </div>
        ) : (
          <div className="m-auto p-4 text-center">
            <p role="status">정류장 정보를 가져오지 못했어요</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={() => void query.refetch()}
            >
              다시 불러오기
            </Button>
          </div>
        )}
      </>
    );
  }
  return <StationArrivalsPanel station={query.data} onClose={onClose} />;
}
