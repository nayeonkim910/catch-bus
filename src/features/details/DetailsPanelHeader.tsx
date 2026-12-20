import type { BusStation } from '@shared/types/bus';
import { formatUpdatedTime } from '@shared/utils/arrival';

type DetailsPanelHeaderProps = {
  station: BusStation;
  updatedAt?: string;
};

export function DetailsPanelHeader({ station, updatedAt }: DetailsPanelHeaderProps) {
  const time = formatUpdatedTime(updatedAt);
  return (
    <section className="flex shrink-0 flex-col gap-1 px-3.5 py-3">
      <h1 className="text-lg font-bold wrap-anywhere text-foreground">{station.name}</h1>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        {station.mobileNo && (
          <span className="rounded-chip bg-muted px-1.25 py-px font-mono text-xs font-medium">
            <span className="sr-only">정류소 번호 </span>
            {station.mobileNo}
          </span>
        )}
        <span>{station.regionName}</span>
        {station.isCenterLane && (
          <span className="rounded-full bg-accent px-2.5 text-xs font-semibold text-primary">
            중앙차로
          </span>
        )}
        {time && <span className="ml-auto whitespace-nowrap text-xs">{time} 기준</span>}
      </div>
    </section>
  );
}
