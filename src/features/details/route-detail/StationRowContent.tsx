import type { RouteStation } from '@shared/types/bus';

type StationRowContentProps = {
  station: RouteStation;
  isTarget: boolean;
};

export function StationRowContent({ station, isTarget }: StationRowContentProps) {
  return (
    <span className="min-w-0 flex-1">
      <strong
        className={`block truncate text-sm ${isTarget ? 'text-primary' : 'text-foreground'}`}
        title={station.name}
      >
        {station.name}
        {isTarget && <span className="ml-1">· 선택 정류장</span>}
      </strong>
      <span className="mt-0.5 block text-xs text-muted-foreground">
        {station.mobileNo ? `정류소 ${station.mobileNo}` : `${station.sequence}번째 정류장`}
      </span>
    </span>
  );
}
