import type { BusStation } from '@shared/types/bus';

type StationSearchResultListProps = {
  stations: BusStation[];
  onSelect: (station: BusStation) => void;
};

export function StationSearchResultList({ stations, onSelect }: StationSearchResultListProps) {
  return (
    <>
      <h2 className="px-3 py-1 text-xs font-semibold text-muted-foreground">정류장</h2>
      <ul className="space-y-0.5">
        {stations.map((station) => (
          <li key={station.id}>
            <button
              className="flex w-full cursor-pointer items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary"
              onClick={() => onSelect(station)}
              type="button"
            >
              <span className="min-w-0">
                <strong className="block truncate text-sm font-semibold text-foreground">
                  {station.name}
                </strong>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                  {station.regionName}
                  {station.isCenterLane ? ' · 중앙차로' : ''}
                </span>
              </span>
              {station.mobileNo && (
                <span className="shrink-0 rounded-md bg-accent px-2 py-1 text-xs font-semibold text-primary">
                  {station.mobileNo}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
