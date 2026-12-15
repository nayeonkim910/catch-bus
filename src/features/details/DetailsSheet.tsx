import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { stationPath } from '@features/selection/paths';
import { MapBottomSheet } from './MapBottomSheet';
import { useSelectionStore } from '@features/selection/selectionStore';
import { FavoritesTab } from './FavoritesTab';
import { SheetViewSwitcher, type SheetView } from './SheetViewSwitcher';

export function DetailsSheet({
  children,
  favoriteCount,
  contentType,
}: {
  children: ReactNode;
  favoriteCount: number;
  contentType: 'home' | 'station' | 'route';
}) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const isRoute = contentType === 'route';
  const initialView = state?.sheetTab === 'favorites' ? 'favorites' : 'station';
  const selectionSeq = useSelectionStore((state) => state.selectionSeq);
  const [open, setOpen] = useState(contentType !== 'home' || Boolean(state?.sheetTab));
  const [activeView, setActiveView] = useState<SheetView>(initialView);
  const [previousSelectionSeq, setPreviousSelectionSeq] = useState(selectionSeq);
  if (selectionSeq !== previousSelectionSeq) {
    setPreviousSelectionSeq(selectionSeq);
    setActiveView('station');
    setOpen(true);
  }

  function openView(view: SheetView) {
    if (isRoute) {
      const stationId = state?.boardingStop?.stationId;
      void navigate(view === 'station' && stationId ? stationPath(stationId) : '/', {
        state: { sheetTab: view },
      });
      return;
    }
    setActiveView(view);
    setOpen(true);
  }

  const showFavorites = !isRoute && activeView === 'favorites';

  return (
    <MapBottomSheet
      expanded={open}
      onExpandedChange={setOpen}
      title={showFavorites ? '즐겨찾기' : isRoute ? '노선 상세' : '정류장 상세'}
      footer={
        <SheetViewSwitcher
          selected={open && !isRoute ? activeView : null}
          favoriteCount={favoriteCount}
          onSelect={openView}
          focusOnMount={state?.sheetTab}
        />
      }
    >
      {showFavorites ? <FavoritesTab /> : children}
    </MapBottomSheet>
  );
}
