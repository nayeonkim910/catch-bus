import { useEffect, useState } from 'react';
import type { BusStation } from '@shared/types/bus';
import { createBusStopMarker } from './busStopMarker';
import type { Coordinates } from './useCurrentLocation';

// 정류장 핀은 정사각형을 45도 돌린 물방울이다. 뾰족한 끝은 중심에서 대각선의 절반만큼 아래에 있다.
// 그 끝이 정류장 좌표에 오도록 핀 높이에 대한 비율로 기준점을 잡는다.
const PIN_TIP_ANCHOR = 0.5 + Math.SQRT1_2;

// 줌 전환 후 지도 중심과 마커의 픽셀 좌표에 남는 반올림 오차를 허용한다.
const CENTER_TOLERANCE_PX = 2;

type StationMarker = {
  overlay: kakao.maps.CustomOverlay;
  element: HTMLButtonElement;
  handleClick: () => void;
};

export function useCurrentLocationMarker(
  map: kakao.maps.Map | null,
  coordinates: Coordinates | null,
) {
  const [isCentered, setIsCentered] = useState(false);

  useEffect(() => {
    if (!map || !coordinates) return;

    const position = new kakao.maps.LatLng(coordinates.latitude, coordinates.longitude);
    const markerElement = document.createElement('div');
    // 카카오 지도 타일은 다크 모드가 없어 항상 밝다. 마커는 앱 테마를 따라가지 않고
    // 프로젝트 primitive를 직접 참조해 항상 라이트 배색으로 고정한다.
    markerElement.className =
      'h-4 w-4 rounded-full border-[3px] border-white bg-[var(--blue-600)] shadow-[0_0_0_8px_rgb(37_99_235/20%)]';

    const overlay = new kakao.maps.CustomOverlay({
      position,
      content: markerElement,
      zIndex: 3,
    });

    overlay.setMap(map);
    map.setLevel(4);
    map.setCenter(position);

    const syncCenter = () => {
      const projection = map.getProjection();
      const center = projection.pointFromCoords(map.getCenter());
      const marker = projection.pointFromCoords(position);
      setIsCentered(
        Math.abs(center.x - marker.x) <= CENTER_TOLERANCE_PX &&
          Math.abs(center.y - marker.y) <= CENTER_TOLERANCE_PX,
      );
    };

    syncCenter();
    kakao.maps.event.addListener(map, 'center_changed', syncCenter);
    return () => {
      kakao.maps.event.removeListener(map, 'center_changed', syncCenter);
      overlay.setMap(null);
    };
  }, [coordinates, map]);

  return Boolean(map && coordinates && isCentered);
}

type UseStationMarkersParams = {
  map: kakao.maps.Map | null;
  stations: BusStation[] | undefined;
  selectedStationId: string | null;
  onStationSelect: (station: BusStation) => void;
};

export function useStationMarkers({
  map,
  stations,
  selectedStationId,
  onStationSelect,
}: UseStationMarkersParams) {
  useEffect(() => {
    if (!map || !stations) return;

    // 가까운 정류장도 서로 다른 stationId를 가지므로 조회 결과를 생략하지 않는다.
    const markers: StationMarker[] = stations.map((station) => {
      const isSelected = station.id === selectedStationId;
      const element = createBusStopMarker(station.name, isSelected);
      const overlay = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(station.latitude, station.longitude),
        content: element,
        xAnchor: 0.5,
        yAnchor: PIN_TIP_ANCHOR,
        zIndex: isSelected ? 4 : 2,
        clickable: true,
      });
      const handleClick = () => onStationSelect(station);

      element.addEventListener('click', handleClick);
      overlay.setMap(map);
      return { overlay, element, handleClick };
    });

    return () => {
      markers.forEach(({ overlay, element, handleClick }) => {
        element.removeEventListener('click', handleClick);
        overlay.setMap(null);
      });
    };
  }, [map, onStationSelect, selectedStationId, stations]);
}
