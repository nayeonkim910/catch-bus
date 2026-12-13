import type { UseQueryResult } from '@tanstack/react-query';
import { useOutletContext } from 'react-router';
import type { BusStation } from '@shared/types/bus';
import { StationTab } from './StationTab';

export type DetailsOutletContext = {
  stationQuery: UseQueryResult<BusStation> | null;
};

export function DetailsContent() {
  const { stationQuery } = useOutletContext<DetailsOutletContext>();
  return <StationTab query={stationQuery} />;
}
