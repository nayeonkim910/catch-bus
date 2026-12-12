import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { FloatingHint } from './FloatingHint';

export type MapControlError = {
  message: string;
  tone: 'warning' | 'danger';
};

type MapStatusHintProps = {
  hasMapError: boolean;
  controlError: MapControlError | null;
  canShowStations: boolean;
  isFetchingStations: boolean;
};

function TopHint(props: ComponentProps<typeof FloatingHint>) {
  return (
    <div className="pointer-events-none absolute inset-x-4 top-4 z-10 mx-auto flex justify-center lg:max-xl:max-w-64">
      <FloatingHint {...props} />
    </div>
  );
}

export function MapStatusHint({
  hasMapError,
  controlError,
  canShowStations,
  isFetchingStations,
}: MapStatusHintProps) {
  if (hasMapError) return null;
  if (controlError) {
    return (
      <TopHint tone={controlError.tone} role="alert">
        {controlError.message}
      </TopHint>
    );
  }
  if (!canShowStations) {
    return (
      <TopHint tone="info" role="status">
        지도를 확대하면 정류장이 표시됩니다.
      </TopHint>
    );
  }
  if (isFetchingStations) {
    return (
      <TopHint
        tone="neutral"
        role="status"
        icon={<LoaderCircle className="motion-safe:animate-spin" />}
      >
        근처 정류장을 찾고 있습니다
      </TopHint>
    );
  }
  return null;
}
