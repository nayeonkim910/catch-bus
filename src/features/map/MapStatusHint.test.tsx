import { render, screen } from '@testing-library/react';
import { MapStatusHint } from './MapStatusHint';

const idle = {
  mapError: null,
  controlError: null,
  canShowStations: true,
  isFetchingStations: false,
};

describe('MapStatusHint', () => {
  it('조회 중 컨트롤 오류가 있으면 오류 안내 하나만 표시한다', () => {
    render(
      <MapStatusHint
        {...idle}
        controlError={{ message: '현재 위치를 확인하지 못했습니다.', tone: 'danger' }}
        isFetchingStations
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('현재 위치를 확인하지 못했습니다.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('지도 오류가 있으면 컨트롤 오류와 조회 상태가 있어도 지도 오류만 표시한다', () => {
    render(
      <MapStatusHint
        {...idle}
        mapError="지도를 불러오지 못했습니다."
        controlError={{ message: '위치 권한이 거부되었습니다.', tone: 'warning' }}
        isFetchingStations
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('지도를 불러오지 못했습니다.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('확대 안내가 조회보다 우선하고 조회가 끝나면 슬롯도 사라진다', () => {
    const { container, rerender } = render(
      <MapStatusHint {...idle} canShowStations={false} isFetchingStations />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('확대');
    rerender(<MapStatusHint {...idle} isFetchingStations />);
    expect(screen.getByRole('status')).toHaveTextContent('근처 정류장을 찾고 있습니다');
    rerender(<MapStatusHint {...idle} />);
    expect(container).toBeEmptyDOMElement();
  });
});
