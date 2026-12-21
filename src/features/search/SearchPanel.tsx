import { useEffect, useId, useRef, type FocusEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { routePath } from '@features/selection/paths';
import { useSelectStation } from '@features/selection/useSelectStation';
import { handleEscape } from '@shared/utils/handleEscape';
import type { BusStation, RouteSummary } from '@shared/types/bus';
import { SearchBar } from './SearchBar';
import { SearchResultList } from './SearchResultList';
import { useBusSearch } from './useBusSearch';

type SearchPanelProps = {
  submittedQuery: string;
  onSelectCurrentDetail: () => void;
  onSubmittedQueryChange: (value: string) => void;
};

export function SearchPanel({
  submittedQuery,
  onSubmittedQueryChange,
  onSelectCurrentDetail,
}: SearchPanelProps) {
  const { query, setQuery, submitSearch, reset, isOpen, isLoading, isError, stations, routes } =
    useBusSearch(submittedQuery, onSubmittedQueryChange);
  const resultsId = useId();
  const { stationId, routeId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const selectStation = useSelectStation();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) reset();
    }
    function dismissSearch() {
      if (containerRef.current?.contains(document.activeElement)) inputRef.current?.focus();
      reset();
    }
    function handleKeyDown(event: KeyboardEvent) {
      handleEscape(event, dismissSearch);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, reset]);

  function handleBlur({ currentTarget, relatedTarget }: FocusEvent<HTMLDivElement>) {
    if (isOpen && relatedTarget instanceof Node && !currentTarget.contains(relatedTarget)) reset();
  }

  function handleSelectRoute(route: RouteSummary) {
    setQuery(route.name);
    if (route.id === routeId && !state?.boardingStop) {
      onSelectCurrentDetail();
      return;
    }
    void navigate(routePath(route.id), { state: { fromApp: true } });
  }

  function handleSelectStation(station: BusStation) {
    setQuery(station.name);
    if (station.id === stationId) onSelectCurrentDetail();
    selectStation(station);
  }

  return (
    <div
      className="relative w-full lg:pointer-events-auto lg:w-88"
      ref={containerRef}
      onBlur={handleBlur}
    >
      <SearchBar
        inputRef={inputRef}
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
