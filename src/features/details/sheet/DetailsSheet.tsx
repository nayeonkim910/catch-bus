import { useLocation, useNavigate } from 'react-router';
import { stationPath } from '@features/selection/paths';
import { EmptyState } from '@shared/components/ui/EmptyState';
import { MapBottomSheet } from './MapBottomSheet';
import type { SheetState } from './useSheetState';
import { PanelContent, type PanelProps } from '../PanelContent';
import { SheetViewSwitcher, type SheetView } from './SheetViewSwitcher';

export function DetailsSheet({
  contentType,
  sheet,
  onSheetChange,
  onClose,
  ...panelProps
}: PanelProps & {
  contentType: 'home' | 'station' | 'route';
  sheet: SheetState;
  onSheetChange: (next: Partial<SheetState>) => void;
}) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const isRoute = contentType === 'route';

  function openView(view: SheetView) {
    if (isRoute) {
      const stationId = state?.boardingStop?.stationId;
      void navigate(view === 'station' && stationId ? stationPath(stationId) : '/', {
        state: { sheetTab: view },
      });
      return;
    }
    onSheetChange({ view, open: true });
  }

  function closeSheet() {
    onSheetChange({ view: 'station', open: false });
    onClose();
  }

  const showFavorites = !isRoute && sheet.view === 'favorites';

  return (
    <MapBottomSheet
      expanded={sheet.open}
      onExpandedChange={(open) => onSheetChange({ open })}
      title={showFavorites ? '즐겨찾기' : isRoute ? '노선 상세' : '정류장 상세'}
      footer={
        <SheetViewSwitcher
          selected={sheet.open && !isRoute ? sheet.view : null}
          favoriteCount={panelProps.favoriteCount}
          onSelect={openView}
          focusOnMount={state?.sheetTab && sheet.view}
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
