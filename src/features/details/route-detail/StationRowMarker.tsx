import { BusIcon } from '@shared/components/ui/BusIcon';

type StationRowMarkerProps = {
  isTarget: boolean;
  isCurrent: boolean;
  accentColor: string;
};

export function StationRowMarker({ isTarget, isCurrent, accentColor }: StationRowMarkerProps) {
  const isHighlighted = isTarget || isCurrent;

  return (
    <>
      <span
        className={`${isHighlighted ? 'size-5 border-[3px]' : 'size-3 border-2'} pointer-events-none absolute left-5 z-10 -translate-x-1/2 rounded-full bg-card`}
        style={{ borderColor: isHighlighted ? accentColor : '#94A3B8' }}
        aria-hidden="true"
      />

      {isCurrent && (
        <span
          className="absolute left-5 z-20 grid size-8 -translate-x-1/2 place-items-center rounded-md border-2 border-white text-white shadow-md"
          style={{ backgroundColor: accentColor }}
          aria-label="현재 버스 위치"
        >
          <BusIcon className="h-5 w-6 stroke-[1.8]" />
        </span>
      )}
    </>
  );
}
