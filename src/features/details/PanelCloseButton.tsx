import type { Ref } from 'react';
import { X } from 'lucide-react';
import { Button } from '@shared/components/ui/Button';

export function PanelCloseButton({
  label,
  ref,
  onClose,
}: {
  label: string;
  ref?: Ref<HTMLButtonElement>;
  onClose: () => void;
}) {
  return (
    <Button ref={ref} variant="tertiary" size="icon-xs" aria-label={label} onClick={onClose}>
      <X size={16} aria-hidden />
    </Button>
  );
}
