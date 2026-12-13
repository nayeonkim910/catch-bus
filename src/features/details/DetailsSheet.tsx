import { useRef, useState, type ReactNode } from 'react';
import { Drawer } from 'vaul';
import { useSelectionStore } from '@features/selection/selectionStore';
import { Button } from '@shared/components/ui/Button';
import { Tabs, TabsContent } from '@shared/components/ui/Tabs';
import { FavoritesTab } from './FavoritesTab';
import { SheetPeekBar } from './SheetPeekBar';
import { SheetTabBar } from './SheetTabBar';

export function DetailsSheet({
  children,
  favoriteCount,
  startOpen,
  title,
  isRoute = false,
}: {
  children: ReactNode;
  favoriteCount: number;
  startOpen: boolean;
  title: string;
  isRoute?: boolean;
}) {
  const selectionSeq = useSelectionStore((state) => state.selectionSeq);
  const [open, setOpen] = useState(startOpen);
  const [activeTab, setActiveTab] = useState('station');
  const entryButtonRef = useRef<HTMLButtonElement | null>(null);
  const [previousSelectionSeq, setPreviousSelectionSeq] = useState(selectionSeq);
  if (selectionSeq !== previousSelectionSeq) {
    setPreviousSelectionSeq(selectionSeq);
    setActiveTab('station');
    setOpen(true);
  }

  function openTab(tab: 'station' | 'favorites', trigger: HTMLButtonElement) {
    entryButtonRef.current = trigger;
    setActiveTab(tab);
    setOpen(true);
  }

  return (
    <Drawer.Root autoFocus open={open} onOpenChange={setOpen}>
      {!isRoute && (
        <SheetPeekBar hidden={open} favoriteCount={favoriteCount} onOpen={openTab} />
      )}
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
          onOpenAutoFocus={(event) => {
            if (!entryButtonRef.current) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            if (entryButtonRef.current?.isConnected) {
              event.preventDefault();
              entryButtonRef.current.focus();
              entryButtonRef.current = null;
            }
          }}
        >
          <div className="mx-auto my-3 h-1.5 w-10 shrink-0 rounded-full bg-muted" aria-hidden />
          <Drawer.Title className="sr-only">
            {isRoute || activeTab === 'station' ? title : '즐겨찾기'}
          </Drawer.Title>
          {isRoute ? (
            children
          ) : (
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="shrink-0 px-4 pb-2">
                <SheetTabBar favoriteCount={favoriteCount} />
              </div>
              <TabsContent value="station" className="flex min-h-0 flex-1 flex-col">
                {children}
              </TabsContent>
              <TabsContent value="favorites" className="flex min-h-0 flex-1 flex-col">
                <FavoritesTab />
              </TabsContent>
            </Tabs>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
