import type { ReactNode, Ref } from 'react';

/**
 * 상세 패널의 데스크톱 컨테이너. 정류장·노선 상세를 좌측 고정 패널에 표시한다.
 * 모바일은 DetailsSheet가 같은 콘텐츠를 시트로 담는다.
 */
export function DetailsPanel({ children, ref }: { children: ReactNode; ref?: Ref<HTMLElement> }) {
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
