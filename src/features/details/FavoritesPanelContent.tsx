import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Button } from '@shared/components/ui/Button';
import { FavoritesTab } from './FavoritesTab';

export function FavoritesPanelContent({ empty, onClose }: { empty: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, [empty]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.isComposing) onClose();
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  return (
    <>
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <h2 className="font-semibold">즐겨찾기</h2>
        <Button
          ref={closeRef}
          variant="tertiary"
          size="icon-sm"
          aria-label="즐겨찾기 닫기"
          onClick={onClose}
        >
          <X size={18} aria-hidden />
        </Button>
      </div>
      <FavoritesTab />
    </>
  );
}
