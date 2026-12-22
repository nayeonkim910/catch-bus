import { Navigate, Outlet, useLocation } from 'react-router';
import { FavoritesView } from './FavoritesView';
import { PanelHeader } from './PanelHeader';
import { usePanelData, type PanelDataInput } from './usePanelData';

export type PanelProps = PanelDataInput & {
  onClose: () => void;
};

type PanelContentProps = PanelProps & {
  isFavoritesView: boolean;
  autoFocusFavorites?: boolean;
};

/**
 * 정류장·노선 상세와 즐겨찾기를 전환할 때 공용 헤더를 유지하고 본문만 교체한다.
 * 각 상세 화면의 헤더와 본문은 같은 조회 결과를 사용한다.
 */
export function PanelContent({ autoFocusFavorites, onClose, ...input }: PanelContentProps) {
  const panel = usePanelData(input);
  const { pathname } = useLocation();

  if (!panel) return <Navigate to="/" replace />;

  return (
    <>
      <PanelHeader panel={panel} autoFocusFavorites={autoFocusFavorites} onClose={onClose} />
      <div className="flex min-h-0 flex-1 flex-col border-t border-border/70">
        {panel.kind === 'favorites' ? <FavoritesView /> : <Outlet key={pathname} context={panel} />}
      </div>
    </>
  );
}
