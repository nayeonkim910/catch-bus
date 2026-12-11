import { RouteBadge } from '@features/routes/RouteBadge';
import type { RouteSummary } from '@shared/types/bus';

type RouteSearchResultListProps = {
  routes: RouteSummary[];
  onSelect: (route: RouteSummary) => void;
};

export function RouteSearchResultList({ routes, onSelect }: RouteSearchResultListProps) {
  return (
    <>
      <h2 className="px-3 py-1 text-xs font-semibold text-muted-foreground">노선</h2>
      <ul className="space-y-0.5">
        {routes.map((route) => (
          <li key={route.id}>
            <button
              className="block w-full cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary"
              type="button"
              onClick={() => onSelect(route)}
            >
              <span className="flex items-center gap-2">
                <RouteBadge routeName={route.name} routeTypeCode={route.typeCode} />
                <span className="text-xs font-medium text-muted-foreground">
                  {route.adminName || route.regionName}
                </span>
              </span>
              <span className="mt-1 block text-xs text-muted-foreground break-keep wrap-anywhere">
                {route.startStationName} → {route.endStationName}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
