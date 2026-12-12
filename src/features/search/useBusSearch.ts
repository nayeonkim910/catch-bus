import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchRoutesQueryOptions, searchStationsQueryOptions } from '@lib/busQueries';

export function useBusSearch(submittedQuery: string, setSubmittedQuery: (value: string) => void) {
  const [query, setQueryText] = useState('');
  const isOpen = submittedQuery.length > 0;
  const routeKeyword = submittedQuery
    .replace(/(\d[A-Z]?)\s*(?:번\s*(?:버스)?|버스)$/iu, '$1')
    .toUpperCase();
  const routeQuery = useQuery({ ...searchRoutesQueryOptions(routeKeyword), enabled: isOpen });
  const stationQuery = useQuery({
    ...searchStationsQueryOptions(submittedQuery),
    enabled: isOpen,
  });

  function setQuery(next: string) {
    setQueryText(next);
    setSubmittedQuery('');
  }

  const reset = useCallback(() => setSubmittedQuery(''), [setSubmittedQuery]);

  function submitSearch() {
    const next = query.trim();
    if (next !== submittedQuery) {
      setSubmittedQuery(next);
      return;
    }

    if (routeQuery.isLoadingError) void routeQuery.refetch();
    if (stationQuery.isLoadingError) void stationQuery.refetch();
  }

  const routes = routeQuery.data ?? [];
  const exact = routes.filter((route) => route.name.toUpperCase() === routeKeyword);
  const other = routes.filter((route) => route.name.toUpperCase() !== routeKeyword);
  return {
    query,
    setQuery,
    submitSearch,
    reset,
    isOpen,
    isLoading: isOpen && (routeQuery.isPending || stationQuery.isPending),
    isError: routeQuery.isLoadingError || stationQuery.isLoadingError,
    stations: stationQuery.data ?? [],
    routes: [...exact, ...other],
  };
}
