import { LocateFixed, LocateOff } from 'lucide-react';
import { MapControlButton, type MapControlState } from './MapControlButton';
import type { LocationStatus } from './useCurrentLocation';

const labels = {
  default: '현재 위치에서 탐색',
  active: '현재 위치 중심',
  loading: '현재 위치 확인 중…',
  denied: '위치 권한이 꺼져 있습니다',
};

type CurrentLocationButtonProps = {
  status: LocationStatus;
  isCentered: boolean;
  onRequest: () => void;
};

export function CurrentLocationButton({
  status,
  isCentered,
  onRequest,
}: CurrentLocationButtonProps) {
  let state: MapControlState = 'default';
  if (status === 'loading' || status === 'denied') state = status;
  if (status === 'success' && isCentered) state = 'active';

  return (
    <MapControlButton
      state={state}
      label={labels[state]}
      icon={state === 'denied' ? LocateOff : LocateFixed}
      onClick={onRequest}
    />
  );
}
