import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { stationPath } from '@features/selection/paths';
import { EmptyState } from '@shared/components/ui/EmptyState';
import { MapBottomSheet } from './MapBottomSheet';
import { useSelectionStore } from '@features/selection/selectionStore';
import { PanelContent, type PanelProps } from '../PanelContent';
import { SheetViewSwitcher, type SheetView } from './SheetViewSwitcher';

export function DetailsSheet({
  contentType,
  onClose,
  ...panelProps
}: PanelProps & {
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

  function closeSheet() {
    setOpen(false);
    setActiveView('station');
    onClose();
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
          favoriteCount={panelProps.favoriteCount}
          onSelect={openView}
          focusOnMount={state?.sheetTab}
        />
      }
    >
      {contentType === 'home' && !showFavorites ? (
        <EmptyState
          title="정류장을 선택해 주세요"
          description="지도에서 정류장 마커를 선택하거나 상단 검색창에서 검색할 수 있습니다."
        />
      ) : (
        <PanelContent {...panelProps} isFavoritesView={showFavorites} onClose={closeSheet} />
      )}
    </MapBottomSheet>
  );
}
