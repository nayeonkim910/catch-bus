import { useEffect, useRef } from 'react';
import { PanelCloseButton } from './PanelCloseButton';
import { FavoritesTab } from './FavoritesTab';

export function FavoritesPanelContent({ empty, onClose }: { empty: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, [empty]);

  return (
    <>
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <h2 className="font-semibold">즐겨찾기</h2>
        <PanelCloseButton ref={closeRef} label="즐겨찾기 닫기" onClose={onClose} />
      </div>
      <FavoritesTab />
    </>
  );
}
