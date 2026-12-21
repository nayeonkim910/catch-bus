import { RefreshCw } from 'lucide-react';
import { PanelCloseButton } from './PanelCloseButton';
import { Button } from '@shared/components/ui/Button';
import type { BusStation } from '@shared/types/bus';
import { formatUpdatedTime } from '@shared/utils/arrival';

type DetailsPanelHeaderProps = {
  station: BusStation;
  updatedAt: number;
  isFetching: boolean;
  onRefresh: () => void;
  onClose: () => void;
};

export function DetailsPanelHeader({
  station,
  updatedAt,
  isFetching,
  onRefresh,
  onClose,
}: DetailsPanelHeaderProps) {
  const time = formatUpdatedTime(updatedAt);
  return (
    <section className="flex shrink-0 flex-col gap-1 bg-card px-3.5 py-3 lg:py-1.75">
      <div className="flex items-center justify-between gap-1.5">
        <h1 className="min-w-0 font-bold wrap-anywhere text-foreground">{station.name}</h1>
        <PanelCloseButton label="정류장 상세 닫기" onClose={onClose} />
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {station.mobileNo && (
            <span className="rounded-chip bg-muted px-1.25 py-px font-mono font-medium">
              <span className="sr-only">정류소 번호 </span>
              {station.mobileNo}
            </span>
          )}
          <span>{station.regionName}</span>
          {station.isCenterLane && (
            <span className="rounded-full bg-accent px-2.5 font-semibold text-primary">
              중앙차로
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
          {time && <span>{time} 갱신</span>}
          <Button
            variant="tertiary"
            size="icon-xs"
            className="size-5.5"
            aria-label="도착 정보 새로고침"
            disabled={isFetching}
            onClick={onRefresh}
          >
            <RefreshCw
              size={13}
              aria-hidden
              className={isFetching ? 'motion-safe:animate-spin' : undefined}
            />
          </Button>
        </div>
      </div>
    </section>
  );
}
