import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider as TooltipProvider } from '@radix-ui/react-tooltip';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { useStationMarkers } from '@features/map/useMapMarkers';
import App from '../../App';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import { makeArrival, makeStation } from '@test/fixtures';
import { stationInfoQueryOptions } from '@lib/busQueries';
import { stationPath } from '@features/selection/paths';
import type { BusStation } from '@shared/types/bus';

import { useSelectionStore } from '@features/selection/selectionStore';
vi.mock(import('@lib/busApi'), async (importOriginal) => ({
  ...(await importOriginal()),
  getStationArrivals: async (stationId) => {
    const arrival = makeArrival({ stationId });
    return { data: { arrivals: [arrival] }, meta: { updatedAt: arrival.updatedAt } };
  },
}));
vi.mock('@features/map/useKakaoMap', () => ({
  useKakaoMap: () => ({ map: null, searchCenter: null, canShowStations: true }),
}));

vi.mock(import('@features/map/useMapMarkers'), async (original) => ({
  ...(await original()),
  useStationMarkers: vi.fn(),
}));

function clickMarker(station: BusStation) {
  const markers = vi.mocked(useStationMarkers).mock.lastCall;
  if (!markers) throw new Error('지도 마커가 준비되지 않았습니다');
  act(() => markers[0].onStationSelect(station));
}

function openDashboard(station?: BusStation) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (station) client.setQueryData(stationInfoQueryOptions(station.id).queryKey, station);
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[station ? stationPath(station.id) : '/']}>
        <TooltipProvider>
          <App />
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

let viewport: EventTarget & { matches: boolean };
beforeEach(() => {
  viewport = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', () => viewport);
  useFavoritesStore.setState({ favorites: [] });
  useSelectionStore.setState({ station: null, selectionSeq: 0 });
});
afterEach(() => vi.unstubAllGlobals());

it('홈에서 저장 항목이 없으면 패널 대신 추가 방법을 안내한다', async () => {
  const user = openDashboard();
  const trigger = screen.getByRole('button', { name: /즐겨찾기 0/ });
  await user.click(trigger);
  expect(screen.getByRole('status')).toHaveTextContent('별표');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('complementary')).toBeNull();
});

it('마지막 즐겨찾기를 삭제해도 패널을 유지하고 닫으면 버튼으로 포커스가 돌아온다', async () => {
  useFavoritesStore.getState().add(makeStation(), makeArrival());
  const user = openDashboard();
  const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
  await user.click(trigger);
  await user.click(screen.getByRole('button', { name: /즐겨찾기 삭제/ }));
  expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
  expect(trigger).toHaveAccessibleName(/즐겨찾기 0/);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('complementary')).toBeNull();
  expect(trigger).toHaveFocus();
});

it('검색과 즐겨찾기를 전환할 때 입력 문구를 보존하고 검색 제출 시 목록을 닫는다', async () => {
  useFavoritesStore.getState().add(makeStation(), makeArrival());
  const user = openDashboard();
  const search = screen.getByRole('searchbox');
  await user.type(search, '수원역{Enter}');
  const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
  await user.click(trigger);
  expect(search).toHaveValue('수원역');
  expect(search).not.toHaveAttribute('aria-controls');
  await user.click(search);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await user.keyboard('{Enter}');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(search).toHaveAttribute('aria-controls');
});

it('데스크톱 정류장 패널에서 탭 없이 즐겨찾기를 열고 닫으면 원래 정류장이 보인다', async () => {
  const station = makeStation({ id: '123' });
  useFavoritesStore.getState().add(station, makeArrival());
  const user = openDashboard(station);
  expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  expect(screen.queryByRole('tablist')).toBeNull();
  await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
  expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: '즐겨찾기 닫기' }));
  expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
});

it('모바일 폭을 거쳐 돌아오면 즐겨찾기 목록이 다시 열리지 않는다', async () => {
  useFavoritesStore.getState().add(makeStation(), makeArrival());
  const user = openDashboard();
  await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
  expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

  function resize(desktop: boolean) {
    act(() => {
      viewport.matches = desktop;
      viewport.dispatchEvent(new Event('change'));
    });
  }
  resize(false);
  expect(screen.queryByRole('complementary')).toBeNull();
  expect(screen.getByRole('button', { name: /즐겨찾기 1/ })).toBeVisible();
  resize(true);
  expect(screen.getByRole('button', { name: /즐겨찾기 1/ })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  expect(screen.queryByRole('complementary')).toBeNull();
});

it('같은 정류장 마커를 다시 누르면 데스크톱 즐겨찾기가 열린 채로 유지된다', async () => {
  const station = makeStation({ id: '123' });
  useSelectionStore.getState().selectStation(station);
  useFavoritesStore.getState().add(station, makeArrival());
  const user = openDashboard(station);
  await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
  expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

  clickMarker(station);
  expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();
});

it('모바일에서 같은 마커는 즐겨찾기와 접힘 상태를 유지하고 다른 마커는 해당 정류장을 연다', async () => {
  viewport.matches = false;
  const station = makeStation({ id: '123' });
  useSelectionStore.getState().selectStation(station);
  const user = openDashboard(station);
  await user.click(screen.getByRole('button', { name: /즐겨찾기 0/ }));
  expect(screen.getByRole('button', { name: /즐겨찾기/, pressed: true })).toBeVisible();
  clickMarker(station);
  expect(screen.getByRole('button', { name: /즐겨찾기/, pressed: true })).toBeVisible();
  await user.keyboard('{Escape}');
  clickMarker(station);
  expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();

  const nextStation = makeStation({ id: '456', name: '다음 정류장' });
  clickMarker(nextStation);
  expect(screen.getByRole('button', { name: '정류장', pressed: true })).toBeVisible();
  expect(screen.getByRole('heading', { name: nextStation.name })).toBeVisible();
});

it('모바일에서 정류장 URL로 직접 진입하면 정류장 목록과 해당 정류장 이름이 보인다', () => {
  viewport.matches = false;
  const station = makeStation({ id: '123' });
  openDashboard(station);
  expect(screen.getByRole('button', { name: '정류장', pressed: true })).toBeVisible();
  expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
});

it('모바일 즐겨찾기를 키보드로 열면 목록을 전환하고 닫은 뒤 같은 버튼으로 다시 연다', async () => {
  viewport.matches = false;
  const user = openDashboard();
  const trigger = screen.getByRole('button', { name: /즐겨찾기 0/ });
  trigger.focus();
  await user.keyboard('{Enter}');
  expect(trigger).toHaveFocus();
  await user.tab({ shift: true });
  const station = screen.getByRole('button', { name: '정류장' });
  expect(station).toHaveFocus();
  await user.keyboard(' ');
  expect(station).toHaveAttribute('aria-pressed', 'true');
  await user.keyboard('{Escape}');
  expect(station).toHaveFocus();
  expect(station).toHaveAttribute('aria-pressed', 'false');
  await user.keyboard('{Enter}');
  expect(station).toHaveAttribute('aria-pressed', 'true');
});

it.each([0, 1])('모바일 홈에서 즐겨찾기 %i건을 누르면 해당 목록을 바로 연다', async (count) => {
  viewport.matches = false;
  const arrival = makeArrival();
  if (count) useFavoritesStore.getState().add(makeStation(), arrival);
  const user = openDashboard();
  const trigger = screen.getByRole('button', { name: `즐겨찾기 ${count}개` });
  await user.click(trigger);
  expect(trigger).toHaveAttribute('aria-pressed', 'true');
  if (count) {
    expect(screen.getByRole('link', { name: `${arrival.routeName}번 노선 상세` })).toBeVisible();
  } else {
    expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
  }
});
