import { useState, type ReactNode } from 'react';
import { Drawer } from 'vaul';
import { Button } from '@shared/components/ui/Button';
import { useSelectionStore } from '@features/selection/selectionStore';

/**
 * 상세 패널의 모바일 컨테이너. 지도 위로 바텀시트가 떠오른다.
 * (데스크톱은 DetailsPanel이 같은 DetailsContent를 좌측 고정 패널로 담는다.)
 *
 * 정류장을 선택할 때마다 열린다(같은 정류장 재선택 포함 — selectionSeq 증가를 감지).
 * 배경을 탭하거나 아래로 내리면 닫히고, 마커를 다시 탭하면 다시 열린다. 열림 상태는 시트가 소유.
 */
export function DetailsSheet({
  children,
  startOpen,
  title,
  isRoute = false,
}: {
  children: ReactNode;
  startOpen: boolean;
  title: string;
  isRoute?: boolean;
}) {
  const selectionSeq = useSelectionStore((state) => state.selectionSeq);
  const [open, setOpen] = useState(startOpen);

  // 정류장 선택(selectionSeq 증가)마다 연다. 상태 변경 조정이라 effect 대신 렌더 중 비교한다.
  const [prevSeq, setPrevSeq] = useState(selectionSeq);
  if (selectionSeq !== prevSeq) {
    setPrevSeq(selectionSeq);
    setOpen(true);
  }

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      {isRoute && !open && (
        <Drawer.Trigger asChild>
          <Button
            variant="secondary"
            className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-30 bg-card shadow-md"
          >
            노선 상세 보기
          </Button>
        </Drawer.Trigger>
      )}
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Drawer.Content
          className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col rounded-t-2xl border-t border-border bg-card outline-none"
          aria-describedby={undefined}
        >
          <div className="mx-auto my-3 h-1.5 w-10 shrink-0 rounded-full bg-muted" aria-hidden />
          <Drawer.Title className="sr-only">{title}</Drawer.Title>
          {children}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
