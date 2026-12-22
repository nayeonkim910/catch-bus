import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { FavoritesLabel } from '@features/favorites/FavoritesLabel';
import { RouteBadge } from '@features/routes/RouteBadge';
import { Button } from '@shared/components/ui/Button';
import { formatUpdatedTime } from '@shared/utils/arrival';
import { PanelCloseButton } from './PanelCloseButton';
import { useCloseButtonFocus } from './useCloseButtonFocus';
import type { PanelData } from './usePanelData';

type PanelHeaderProps = {
  panel: PanelData;
  autoFocusFavorites?: boolean;
  onClose: () => void;
};

const closeLabels = {
  station: '정류장 상세 닫기',
  route: '노선 상세 닫기',
  favorites: '즐겨찾기 닫기',
};

/** 세 화면의 제목과 보조 정보가 바뀌어도 같은 닫기 버튼을 유지한다. */
export function PanelHeader({ panel, autoFocusFavorites, onClose }: PanelHeaderProps) {
  const closeRef = useCloseButtonFocus(
    panel.kind === 'favorites' ? panel.count : null,
    autoFocusFavorites,
  );

  return (
    <header className="flex shrink-0 flex-col gap-1 bg-card px-3.5 py-3 lg:py-1.75">
      <div className="flex items-center gap-1.5">
        {panel.kind === 'route' && <RouteBackButton />}
        <div className="min-w-0 flex-1">
          <PanelTitle panel={panel} />
        </div>
        <PanelCloseButton ref={closeRef} label={closeLabels[panel.kind]} onClose={onClose} />
      </div>
      <div className="flex min-h-5.5 items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <PanelMeta panel={panel} />
        </div>
        {panel.kind === 'station' && panel.station && (
          <ArrivalRefresh
            updatedAt={panel.arrivals.dataUpdatedAt}
            isFetching={panel.arrivals.isFetching}
            onRefresh={panel.refreshArrivals}
          />
        )}
      </div>
    </header>
  );
}

function RouteBackButton() {
  const { state } = useLocation();
  const navigate = useNavigate();

  function goBack() {
    if (state?.fromApp === true) void navigate(-1);
    else void navigate('/', { replace: true });
  }

  return (
    <Button variant="tertiary" size="icon-xs" aria-label="이전 화면" onClick={goBack}>
      <ArrowLeft size={16} aria-hidden />
    </Button>
  );
}

function PanelTitle({ panel }: { panel: PanelData }) {
  const route = panel.kind === 'route' ? panel.routeInfo.data : undefined;
  const stationName = panel.kind === 'station' ? panel.station?.name : undefined;
  if (!route && !stationName && panel.kind !== 'favorites') return null;

  return (
    <h1 className="flex flex-wrap items-center gap-1.5 font-bold wrap-anywhere text-foreground">
      {panel.kind === 'favorites' && <FavoritesLabel count={panel.count} showCount={false} />}
      {stationName}
      {route && <RouteBadge routeName={route.name} routeTypeCode={route.typeCode} />}
      {route?.adminName && (
        <span className="text-xs font-semibold text-muted-foreground">{route.adminName}</span>
      )}
    </h1>
  );
}

function PanelMeta({ panel }: { panel: PanelData }) {
  if (panel.kind === 'favorites') return <span>저장한 노선 {panel.count}개</span>;

  if (panel.kind === 'route') {
    const route = panel.routeInfo.data;
    if (!route) return null;
    const { startStationName, endStationName } = route;
    const label =
      startStationName === endStationName
        ? startStationName
        : `${startStationName} → ${endStationName}`;
    return (
      <span className="line-clamp-2 break-keep wrap-anywhere" title={label}>
        {label}
      </span>
    );
  }

  const { station } = panel;
  if (!station) return null;
  return (
    <>
      {station.mobileNo && (
        <span className="rounded-chip bg-muted px-1.25 py-px font-mono font-medium">
          <span className="sr-only">정류소 번호 </span>
          {station.mobileNo}
        </span>
      )}
      <span>{station.regionName}</span>
      {station.isCenterLane && (
        <span className="rounded-full bg-accent px-2.5 font-semibold text-primary">중앙차로</span>
      )}
    </>
  );
}

function ArrivalRefresh({
  updatedAt,
  isFetching,
  onRefresh,
}: {
  updatedAt: number;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  const time = formatUpdatedTime(updatedAt);
  return (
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
  );
}
