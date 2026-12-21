import type { ReactNode, Ref } from 'react';
import { usePanelEscape } from './usePanelEscape';

/** 데스크톱에서 정류장 상세·노선 상세·즐겨찾기가 공유하는 좌측 패널. */
export function DetailsPanel({
  children,
  ref,
  onClose,
}: {
  children: ReactNode;
  ref?: Ref<HTMLElement>;
  onClose: () => void;
}) {
  usePanelEscape(true, onClose);

  return (
    <aside
      ref={ref}
      className="absolute top-18 bottom-4 left-4 z-20 flex w-88 flex-col overflow-hidden rounded-floating border border-border bg-background shadow-floating"
      aria-label="상세 패널"
    >
      {children}
    </aside>
  );
}
