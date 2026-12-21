import { create } from 'zustand';
import type { BusStation } from '@shared/types/bus';

type SelectionStore = {
  station: BusStation | null;
  /** 같은 ID의 검색 결과를 다시 골라도 증가한다. 모바일 시트는 접혀 있으면 펼치고, 지도는 정류장이 화면 밖이면 중심을 옮긴다. */
  selectionSeq: number;
  selectStation: (station: BusStation) => void;
  clearStation: () => void;
};

export const useSelectionStore = create<SelectionStore>()((set) => ({
  station: null,
  selectionSeq: 0,
  clearStation: () => set({ station: null }),
  selectStation: (station) => set((state) => ({ station, selectionSeq: state.selectionSeq + 1 })),
}));
