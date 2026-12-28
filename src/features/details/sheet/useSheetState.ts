import { useState } from 'react';
import { useLocation } from 'react-router';
import type { SheetView } from './SheetViewSwitcher';

export type SheetState = { view: SheetView; open: boolean };

/** 방문 기록마다 시트의 마지막 모습을 기억해 뒤로가기로 돌아왔을 때 복원한다. */
export function useSheetState(isDesktop: boolean, isHome: boolean) {
  const { key, state } = useLocation();
  const [sheets, setSheets] = useState<Record<string, SheetState>>({});
  const initialSheet: SheetState = {
    view: state?.sheetTab ?? 'station',
    open: !isHome || Boolean(state?.sheetTab),
  };
  const sheet = sheets[key] ?? initialSheet;

  function updateSheet(next: Partial<SheetState>) {
    setSheets((current) => ({
      ...current,
      [key]: { ...(current[key] ?? initialSheet), ...next },
    }));
  }

  // 즐겨찾기 표시는 화면 폭별 상태라 데스크톱 폭에서는 현재 기록의 즐겨찾기 탭을 닫는다.
  // 정류장·노선 시트의 접힘은 유지한다.
  if (isDesktop && sheet.view === 'favorites') {
    updateSheet({ view: 'station', open: sheet.open && !isHome });
  }

  return { sheet, updateSheet };
}
