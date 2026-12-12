import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { BusStation } from '@shared/types/bus';
import { stationPath } from './paths';
import { useSelectionStore } from './selectionStore';

export function useSelectStation() {
  const navigate = useNavigate();
  const { stationId } = useParams();
  return useCallback(
    (station: BusStation) => {
      useSelectionStore.getState().selectStation(station);
      if (station.id !== stationId) void navigate(stationPath(station.id));
    },
    [navigate, stationId],
  );
}
