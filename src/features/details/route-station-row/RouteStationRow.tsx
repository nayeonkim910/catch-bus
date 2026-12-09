import type { RefObject } from 'react';
import type { RouteStation } from '@shared/types/bus';
import { StationRowContent } from './StationRowContent';
import { StationRowMarker } from './StationRowMarker';

type RouteStationRowProps = {
  station: RouteStation;
  targetStationId: string;
  targetStationOrder: number;
  currentStationSequence: number | null;
  accentColor: string;
  targetRef: RefObject<HTMLLIElement | null>;
};

export function RouteStationRow({
  station,
  targetStationId,
  targetStationOrder,
  currentStationSequence,
  accentColor,
  targetRef,
}: RouteStationRowProps) {
  const isTarget = station.id === targetStationId && station.sequence === targetStationOrder;
  // 정류장명은 중복될 수 있으므로 현재 버스 위치는 노선 내 순번으로 판별한다.
  const isCurrent = station.sequence === currentStationSequence;

  return (
    <li
      className={`relative flex min-h-16 items-center gap-3 rounded-lg py-2 pr-3 pl-11 ${isTarget ? 'bg-accent' : 'hover:bg-accent'}`}
      ref={isTarget ? targetRef : undefined}
    >
      <StationRowMarker isTarget={isTarget} isCurrent={isCurrent} accentColor={accentColor} />
      <StationRowContent station={station} isTarget={isTarget} />
    </li>
  );
}
