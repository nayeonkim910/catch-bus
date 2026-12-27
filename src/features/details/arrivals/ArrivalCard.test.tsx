import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { ArrivalCard } from './ArrivalCard';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import type { BusArrival } from '@shared/types/bus';
import { makeArrival, makeStation, makeVehicle } from '@test/fixtures';

// 상세 노선 조회를 대체해, 카드의 도착 정보와 상호작용을 독립적으로 검증한다.
vi.mock('@features/routes/useRouteStationData', () => ({
  useRouteStationData: () => ({ data: undefined, isLoading: false }),
}));

beforeEach(() => {
  // Zustand persist store는 모듈 싱글턴이라 테스트 간 상태를 초기화한다.
  localStorage.clear();
  useFavoritesStore.setState({ favorites: [] });
});

function CurrentAddress() {
  const { pathname } = useLocation();
  return <output aria-label="현재 주소">{pathname}</output>;
}

function renderCard(overrides: Partial<BusArrival> = {}) {
  const station = makeStation({ id: 'S1', name: '강남역' });
  const arrival = makeArrival({ stationId: 'S1', routeId: '200', routeName: '360', ...overrides });
  render(
    <MemoryRouter initialEntries={['/stops/100']}>
      <ArrivalCard station={station} arrival={arrival} />
      <CurrentAddress />
    </MemoryRouter>,
  );
  return { user: userEvent.setup() };
}

describe('ArrivalCard 차량별 도착 정보', () => {
  it('잔여석이 같아도 차량별로 표시하며 상세 노선을 펼쳐도 중복하지 않는다', async () => {
    const { user } = renderCard({
      routeName: 'M5107',
      routeTypeCode: 14,
      first: makeVehicle({ remainingSeats: 12 }),
      second: makeVehicle({
        vehicleId: 'V2',
        arrivalSeconds: 660,
        remainingSeats: 12,
      }),
    });

    const [firstRow, secondRow] = screen.getAllByRole('listitem');
    expect(within(firstRow).getByText('12석 남음')).toBeVisible();
    expect(within(secondRow).getByText('12석 남음')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '상세 노선' }));
    expect(screen.getByRole('heading', { name: '전체 경유 정류장' })).toBeVisible();
    expect(screen.getByLabelText('현재 주소')).toHaveTextContent(/^\/stops\/100$/);
    expect(screen.getAllByText('12석 남음')).toHaveLength(2);
  });

  it.each([-1, null])('잔여석 0석과 누락값 %s을 차량별로 구분한다', (remainingSeats) => {
    renderCard({
      routeTypeCode: 14,
      first: makeVehicle({ remainingSeats: 0 }),
      second: makeVehicle({
        vehicleId: 'V2',
        arrivalSeconds: 660,
        remainingStops: 3,
        isLowFloor: true,
        remainingSeats,
      }),
    });

    const [firstRow, secondRow] = screen.getAllByRole('listitem');
    expect(within(firstRow).getByText('0석')).toBeVisible();
    expect(within(secondRow).getByText('-')).toBeVisible();
  });

  it('일반버스의 도착 시간, 남은 정거장, 저상 여부와 혼잡도를 차량별 행에 표시한다', () => {
    renderCard({
      routeName: '88B',
      routeTypeCode: 13,
      first: makeVehicle({
        arrivalSeconds: 180,
        remainingStops: 1,
        isLowFloor: true,
        crowdedCode: 1,
        remainingSeats: null,
      }),
      second: makeVehicle({
        vehicleId: 'V2',
        arrivalSeconds: 660,
        remainingStops: 6,
        crowdedCode: 3,
        remainingSeats: null,
      }),
    });

    const [firstRow, secondRow] = screen.getAllByRole('listitem');
    const firstVehicle = within(firstRow);
    const secondVehicle = within(secondRow);
    expect(firstVehicle.getByText('3분 후')).toBeVisible();
    expect(firstVehicle.getByText('1정거장 전')).toBeVisible();
    expect(firstVehicle.getByText('저상')).toBeVisible();
    expect(firstVehicle.getByText('여유')).toBeVisible();
    expect(secondVehicle.getByText('11분 후')).toBeVisible();
    expect(secondVehicle.getByText('6정거장 전')).toBeVisible();
    expect(secondVehicle.getByText('혼잡')).toBeVisible();
    expect(secondVehicle.queryByText('저상')).not.toBeInTheDocument();
    expect(screen.queryByText('-')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /88B번 노선 상세/ })).toHaveAccessibleDescription(
      /3분 후.*11분 후/,
    );
  });

  it('다음 차량 정보가 없으면 첫 차량만 표시한다', () => {
    renderCard({
      routeTypeCode: 14,
      first: makeVehicle({ remainingSeats: 12 }),
      second: null,
    });

    const row = screen.getByRole('listitem');
    expect(row).toHaveTextContent(/^첫 차량/);
    expect(within(row).getByText('3분 후')).toBeVisible();
  });

  it.each([
    ['STOP', '운행 종료'],
    ['WAIT', '회차지 대기'],
    ['RUN', '도착 정보 없음'],
  ])('차량 정보가 없고 운행 상태가 %s일 때 %s을 표시한다', (status, label) => {
    renderCard({ first: null, second: null, status });

    expect(screen.getByText(label)).toBeVisible();
    expect(screen.getByRole('link', { name: '360번 노선 상세' })).toHaveAccessibleDescription(
      label,
    );
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});

describe('ArrivalCard 즐겨찾기', () => {
  it('별 버튼을 클릭하면 현재 정류장 주소에서 즐겨찾기에 추가한다', async () => {
    const { user } = renderCard();
    const addButton = screen.getByRole('button', { name: /즐겨찾기 추가/ });
    expect(addButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(addButton);

    expect(screen.getByRole('button', { name: /즐겨찾기 삭제/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(useFavoritesStore.getState().favorites).toHaveLength(1);
    expect(screen.getByLabelText('현재 주소')).toHaveTextContent(/^\/stops\/100$/);
  });

  it('카드의 노선 링크를 클릭하면 노선 상세 주소를 연다', async () => {
    const { user } = renderCard();

    await user.click(screen.getByRole('link', { name: '360번 노선 상세' }));

    expect(screen.getByLabelText('현재 주소')).toHaveTextContent(/^\/routes\/200$/);
  });
});
