import busStopIcon from './busStopIcon.svg?raw';

// 세 모서리만 둥글게 하고 45도 돌려 아래가 뾰족한 물방울을 만든다. 뾰족한 끝이 정류장 좌표를 가리킨다.
const pinShape =
  'grid rotate-45 cursor-pointer place-items-center rounded-[50%_50%_0_50%] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue-600)]';

export function createBusStopMarker(stationName: string, isSelected: boolean) {
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.title = stationName;
  marker.setAttribute('aria-label', `${stationName} 정류장 선택`);
  // 카카오 지도 타일은 다크 모드가 없어 항상 밝다. 그래서 지도 위 마커는 앱 테마(semantic 토큰)를
  // 따라가지 않고, 프로젝트 primitive를 직접 참조해 항상 라이트 배색으로 고정한다.
  // 그림자는 핀과 함께 45도 돌아가므로 x와 y를 같게 줘야 화면에서 아래로 떨어진다.
  marker.className = `${pinShape} ${
    isSelected
      ? 'size-11 border-[3px] border-white bg-[var(--blue-600)] text-white shadow-[3px_3px_14px_rgb(15_23_42/35%)]'
      : 'size-7.5 border-2 border-[var(--blue-200)] bg-white text-[var(--blue-600)] shadow-[2px_2px_10px_rgb(15_23_42/25%)] hover:border-[var(--blue-300)] hover:bg-[var(--blue-50)]'
  }`;
  // 고정된 SVG 파일만 삽입하며 stationName 등 외부 데이터는 마크업에 포함하지 않는다.
  marker.innerHTML = busStopIcon;

  const icon = marker.querySelector('svg');
  // 핀이 돌아간 만큼 그림을 반대로 돌려 바로 세운다.
  icon?.setAttribute('class', `-rotate-45 ${isSelected ? 'size-7' : 'size-5'}`);

  return marker;
}
