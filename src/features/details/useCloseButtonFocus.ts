import { useEffect, useRef } from 'react';

export function useCloseButtonFocus(itemCount: number | null, autoFocus = false) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const isListOpen = itemCount !== null;
  const hadItems = useRef(false);

  useEffect(() => {
    if (isListOpen && autoFocus) closeRef.current?.focus();
  }, [isListOpen, autoFocus]);

  useEffect(() => {
    const becameEmpty = hadItems.current && itemCount === 0;
    hadItems.current = (itemCount ?? 0) > 0;

    if (becameEmpty && document.activeElement === document.body) {
      closeRef.current?.focus();
    }
  }, [itemCount]);

  return closeRef;
}
