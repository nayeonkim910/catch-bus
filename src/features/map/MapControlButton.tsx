import { LoaderCircle, type LucideIcon } from 'lucide-react';
import { Button } from '@shared/components/ui/Button';
import { Tooltip } from '@shared/components/ui/Tooltip';

const stateStyles = {
  default:
    'border-border bg-card text-muted-foreground group-hover/control:border-border-strong group-hover/control:bg-muted',
  active: 'border-2 border-border-selected bg-surface-selected text-primary',
  loading: 'border-map-locating-border bg-info-muted text-info',
  denied: 'border-warning bg-warning-muted text-warning-muted-foreground',
};

export type MapControlState = keyof typeof stateStyles;

type MapControlButtonProps = {
  state: MapControlState;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
};

export function MapControlButton({ state, label, icon, onClick }: MapControlButtonProps) {
  const isLoading = state === 'loading';
  const Icon = isLoading ? LoaderCircle : icon;

  return (
    <Tooltip content={label} side="left">
      <Button
        variant={null}
        size="icon-md"
        className="group/control rounded-sm max-lg:-m-0.5 max-lg:size-11"
        aria-label={label}
        aria-busy={isLoading}
        aria-disabled={isLoading}
        onClick={isLoading ? undefined : onClick}
      >
        <span
          className={`inline-flex size-10 items-center justify-center rounded-sm border shadow-floating ${stateStyles[state]}`}
        >
          <Icon
            size={20}
            aria-hidden
            className={isLoading ? 'motion-safe:animate-spin' : undefined}
          />
        </span>
      </Button>
    </Tooltip>
  );
}
