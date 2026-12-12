import { useCallback, useState } from 'react';
import { useLocation } from 'react-router';
import { useSelectionStore } from '@features/selection/selectionStore';
import { useFavorites } from './useFavorites';

export function useDashboardFavorites(enabled: boolean) {
  const { favorites } = useFavorites();
  const { key } = useLocation();
  const selectionSeq = useSelectionStore((state) => state.selectionSeq);

  const navigationKey = `${key}:${selectionSeq}`;
  const [panelOpenedAt, setPanelOpenedAt] = useState<string | null>(null);
  const [hintRequestedAt, setHintRequestedAt] = useState<string | null>(null);
  const count = favorites.length;

  if (panelOpenedAt !== null && (!enabled || panelOpenedAt !== navigationKey)) {
    setPanelOpenedAt(null);
  }
  if (hintRequestedAt !== null && (!enabled || hintRequestedAt !== navigationKey || count > 0)) {
    setHintRequestedAt(null);
  }

  function handleButtonClick() {
    if (panelOpenedAt !== null) setPanelOpenedAt(null);
    else if (count === 0) setHintRequestedAt(navigationKey);
    else setPanelOpenedAt(navigationKey);
  }

  const dismissHint = useCallback(() => setHintRequestedAt(null), []);
  const closePanel = useCallback(() => setPanelOpenedAt(null), []);

  return {
    count,
    isPanelOpen: panelOpenedAt !== null,
    showEmptyHint: hintRequestedAt !== null,
    handleButtonClick,
    dismissHint,
    closePanel,
  };
}
