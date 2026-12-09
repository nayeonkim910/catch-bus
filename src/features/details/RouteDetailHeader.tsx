import { ArrowLeft } from 'lucide-react';
import { RouteBadge } from '@features/routes/RouteBadge';
import { Button } from '@shared/components/ui/Button';
import type { RouteSummary } from '@shared/types/bus';

export function RouteDetailHeader({ info, onBack }: { info?: RouteSummary; onBack: () => void }) {
  const routeLabel =
    info &&
    (info.startStationName === info.endStationName
      ? info.startStationName
      : `${info.startStationName} → ${info.endStationName}`);

  return (
    <header className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2">
      <Button variant="tertiary" size="icon" aria-label="이전 화면" onClick={onBack}>
        <ArrowLeft className="size-5" aria-hidden />
      </Button>
      {info && (
        <div className="min-w-0 pt-1">
          <h1 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold">
            <RouteBadge routeName={info.name} routeTypeCode={info.typeCode} />
            {info.adminName && (
              <span className="text-xs text-muted-foreground">{info.adminName}</span>
            )}
          </h1>
          <p
            className="mt-1 line-clamp-2 text-sm leading-tight font-medium break-keep wrap-anywhere"
            title={routeLabel}
          >
            {routeLabel}
          </p>
        </div>
      )}
    </header>
  );
}
