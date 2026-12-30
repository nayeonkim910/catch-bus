import type { RefObject } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { stationPath } from '@features/selection/paths';
import { buttonVariants } from '@shared/components/ui/button.styles';
import type { RouteStation } from '@shared/types/bus';
import { cn } from '@shared/utils/cn';
import { StationRowContent } from './StationRowContent';
import { StationRowMarker } from './StationRowMarker';

type RouteStationRowProps = {
  station: RouteStation;
  isTarget: boolean;
  currentStationSequence: number | null;
  accentColor: string;
  targetRef: RefObject<HTMLLIElement | null>;
  onSelect?: () => void;
};

export function RouteStationRow({
  station,
  isTarget,
  currentStationSequence,
  accentColor,
  targetRef,
  onSelect,
}: RouteStationRowProps) {
  // 정류장명은 중복될 수 있으므로 현재 버스 위치는 노선 내 순번으로 판별한다.
  const isCurrent = station.sequence === currentStationSequence;

  return (
    <li
      className={cn(
        'relative flex min-h-16 items-center gap-3 rounded-lg py-2 pr-3 pl-11',
        isTarget ? 'bg-accent' : onSelect && 'hover:bg-accent',
      )}
      ref={isTarget ? targetRef : undefined}
    >
      <StationRowMarker isTarget={isTarget} isCurrent={isCurrent} accentColor={accentColor} />
      {onSelect ? (
        <>
          <button
            type="button"
            aria-pressed={isTarget}
            className="min-w-0 flex-1 cursor-pointer text-left after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            onClick={onSelect}
          >
            <StationRowContent station={station} isTarget={isTarget} />
          </button>
          {isTarget && (
            <Link
              to={stationPath(station.id)}
              aria-label={`${station.name} 정류장 상세`}
              className={cn(
                buttonVariants({ variant: 'link', size: 'xs' }),
                'relative underline-offset-2 hover:underline',
              )}
            >
              정류장 상세
              <ChevronRight className="size-3.5" />
            </Link>
          )}
        </>
      ) : (
        <StationRowContent station={station} isTarget={isTarget} />
      )}
    </li>
  );
}
