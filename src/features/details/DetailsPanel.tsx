import type { ReactNode, Ref } from 'react';

/**
 * 상세 패널의 데스크톱 컨테이너. 정류장·노선 상세를 좌측 고정 패널에 표시한다.
 * 모바일은 DetailsSheet가 같은 콘텐츠를 시트로 담는다.
 */
export function DetailsPanel({ children, ref }: { children: ReactNode; ref?: Ref<HTMLElement> }) {
  return (
    <aside
      ref={ref}
      className="absolute top-18 bottom-4 left-4 z-20 flex w-(--details-panel) flex-col overflow-hidden rounded-[1.25rem] border border-border/70 bg-card/90 shadow-[0_20px_50px_rgba(15,23,42,0.14)] backdrop-blur-xl"
      aria-label="상세 패널"
    >
      {children}
    </aside>
  );
}
