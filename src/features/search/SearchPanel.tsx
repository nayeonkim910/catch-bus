import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { routePath } from '@features/selection/paths';
import { useSelectStation } from '@features/selection/useSelectStation';
import type { BusStation, RouteSummary } from '@shared/types/bus';
import { SearchBar } from './SearchBar';
import { SearchResultList } from './SearchResultList';
import { useBusSearch } from './useBusSearch';

const RESULTS_ID = 'bus-search-results';

export function SearchPanel() {
  const location = useLocation();
  const navigate = useNavigate();
  const selectStation = useSelectStation();
  const containerRef = useRef<HTMLDivElement>(null);
  const { query, setQuery, submitSearch, reset, isOpen, isLoading, isError, stations, routes } =
    useBusSearch();

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) reset();
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, reset]);

  function handleSelectRoute(route: RouteSummary) {
    setQuery(route.name);
    const path = routePath(route.id);
    if (path === location.pathname && !location.state?.boardingStop) return;
    void navigate(path, { state: { fromApp: true } });
  }

  function handleSelectStation(station: BusStation) {
    setQuery(station.name);
    selectStation(station);
  }

  return (
    <div
      className="relative ml-1.5 w-[calc(100%-12px)] sm:ml-3 sm:w-[calc(100%-24px)] lg:pointer-events-auto lg:absolute lg:top-4 lg:left-1/2 lg:ml-0 lg:w-[min(440px,calc(100vw-46rem))] lg:-translate-x-1/2"
      ref={containerRef}
    >
      <SearchBar
        query={query}
        isLoading={isLoading}
        resultsId={isOpen ? RESULTS_ID : undefined}
        onQueryChange={setQuery}
        onSubmit={submitSearch}
        onDismiss={reset}
      />

      {isOpen && (
        <SearchResultList
          id={RESULTS_ID}
          routes={routes}
          stations={stations}
          isLoading={isLoading}
          isError={isError}
          onSelectRoute={handleSelectRoute}
          onSelectStation={handleSelectStation}
        />
      )}
    </div>
  );
}
