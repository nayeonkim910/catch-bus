import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { BusArrival, BusStation } from '@shared/types/bus';
import { stationPath } from './paths';
import { useSelectionStore } from './selectionStore';

export function useSelectStation() {
  const navigate = useNavigate();
  const { stationId } = useParams();
  return useCallback(
    (station: BusStation, arrival?: BusArrival) => {
      const selection = useSelectionStore.getState();
      if (arrival) selection.selectRoute(arrival, station);
      else selection.selectStation(station);
      if (station.id !== stationId) void navigate(stationPath(station.id));
    },
    [navigate, stationId],
  );
}
