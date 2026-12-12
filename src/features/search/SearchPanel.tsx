import { useEffect, useId, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { routePath } from '@features/selection/paths';
import { useSelectStation } from '@features/selection/useSelectStation';
import type { BusStation, RouteSummary } from '@shared/types/bus';
import { SearchBar } from './SearchBar';
import { SearchResultList } from './SearchResultList';
import { useBusSearch } from './useBusSearch';

type SearchPanelProps = {
  submittedQuery: string;
  onSubmittedQueryChange: (value: string) => void;
};

export function SearchPanel({ submittedQuery, onSubmittedQueryChange }: SearchPanelProps) {
  const { query, setQuery, submitSearch, reset, isOpen, isLoading, isError, stations, routes } =
    useBusSearch(submittedQuery, onSubmittedQueryChange);
  const resultsId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const selectStation = useSelectStation();
  const containerRef = useRef<HTMLDivElement>(null);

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
    <div className="relative w-full lg:pointer-events-auto lg:w-88" ref={containerRef}>
      <SearchBar
        query={query}
        isLoading={isLoading}
        resultsId={isOpen ? resultsId : undefined}
        onQueryChange={setQuery}
        onSubmit={submitSearch}
        onDismiss={reset}
      />

      {isOpen && (
        <SearchResultList
          id={resultsId}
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
