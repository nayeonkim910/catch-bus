import busStopIcon from './busStopIcon.svg?raw';

// 세 모서리만 둥글게 해 45도 돌린 물방울. 뾰족한 끝이 좌표에 오도록 높이의 (0.5 + √½)배만큼 올린다.
const pinShape =
  'absolute grid -translate-x-1/2 -translate-y-[120.71%] rotate-45 cursor-pointer place-items-center rounded-[50%_50%_0_50%] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue-600)]';

export function createBusStopMarker(stationName: string, isSelected: boolean) {
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.title = stationName;
  marker.setAttribute('aria-label', `${stationName} 정류장 선택`);
  // 지도 타일은 항상 밝으므로 앱 테마 대신 primitive 색으로 고정한다.
  // 핀이 돌아가 있어 그림자의 x와 y가 같아야 아래로 떨어진다.
  marker.className = `${pinShape} ${
    isSelected
      ? 'size-11 border-[3px] border-white bg-[var(--blue-600)] text-white shadow-[3px_3px_14px_rgb(15_23_42/35%)]'
      : 'size-7.5 border-2 border-[var(--blue-200)] bg-white text-[var(--blue-600)] shadow-[2px_2px_10px_rgb(15_23_42/25%)] hover:border-[var(--blue-300)] hover:bg-[var(--blue-50)]'
  }`;
  // 고정된 SVG만 넣는다. 외부 데이터는 마크업에 넣지 않는다.
  marker.innerHTML = busStopIcon;

  const icon = marker.querySelector('svg');
  icon?.setAttribute('class', `-rotate-45 ${isSelected ? 'size-7' : 'size-5'}`);

  return marker;
}
