import { useEffect, useRef } from 'react';
import { cn } from '@shared/utils/cn';
import type { RouteStation } from '@shared/types/bus';
import { getRouteTheme } from '@shared/utils/routeTheme';
import { RouteStationRow } from './route-station-row/RouteStationRow';

type RouteStationDetailsProps = {
  id: string;
  layout?: 'preview' | 'panel';
  stations: RouteStation[] | undefined;
  boardingStop?: Pick<RouteStation, 'id' | 'sequence'>;
  currentStationSequence?: number | null;
  routeTypeCode: number;
  isLoading: boolean;
};

export function RouteStationDetails({
  id,
  layout = 'preview',
  stations,
  boardingStop,
  currentStationSequence = null,
  routeTypeCode,
  isLoading,
}: RouteStationDetailsProps) {
  const theme = getRouteTheme(routeTypeCode);
  const listRef = useRef<HTMLOListElement>(null);
  const targetRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const target = targetRef.current;
    if (!list || !target) return;

    list.scrollTop = target.offsetTop - list.clientHeight / 2 + target.clientHeight / 2;
  }, [stations, boardingStop?.id, boardingStop?.sequence]);

  return (
    <div className="col-span-full flex min-h-0 flex-1 flex-col border-t border-border pt-3" id={id}>
      <h3 className="mb-3 shrink-0 text-sm font-semibold text-foreground">전체 경유 정류장</h3>
      {isLoading ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          노선 정보를 불러오는 중입니다.
        </p>
      ) : stations && stations.length > 0 ? (
        <div className="relative flex min-h-0 flex-col">
          <span
            className="pointer-events-none absolute top-5 bottom-5 left-[19px] w-0.5 bg-border"
            aria-hidden="true"
          />
          <ol
            className={cn(
              'hover-scrollbar relative min-h-0 overflow-y-auto pr-2',
              layout === 'preview' && 'max-h-80',
            )}
            ref={listRef}
          >
            {stations.map((station) => (
              <RouteStationRow
                key={`${station.id}-${station.sequence}`}
                station={station}
                isTarget={
                  station.id === boardingStop?.id && station.sequence === boardingStop.sequence
                }
                currentStationSequence={currentStationSequence}
                accentColor={theme.accentColor}
                targetRef={targetRef}
              />
            ))}
          </ol>
        </div>
      ) : (
        <p className="py-4 text-center text-sm text-muted-foreground">노선 정보가 없습니다.</p>
      )}
    </div>
  );
}
