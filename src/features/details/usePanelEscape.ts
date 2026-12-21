import { useEffect, useEffectEvent } from 'react';
import { handleEscape } from '@shared/utils/handleEscape';

export function usePanelEscape(open: boolean, onDismiss: () => void) {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      handleEscape(event, dismiss);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);
}
