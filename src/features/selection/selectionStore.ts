import { create } from 'zustand';
import type { BusStation } from '@shared/types/bus';

type SelectionStore = {
  station: BusStation | null;
  /** 정류장 선택 횟수. 같은 정류장을 다시 선택해도 값이 바뀌어 모바일 시트가 다시 열린다. */
  selectionSeq: number;
  selectStation: (station: BusStation) => void;
};

export const useSelectionStore = create<SelectionStore>()((set) => ({
  station: null,
  selectionSeq: 0,
  selectStation: (station) => set((state) => ({ station, selectionSeq: state.selectionSeq + 1 })),
}));
