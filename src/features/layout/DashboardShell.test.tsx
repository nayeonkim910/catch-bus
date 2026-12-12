import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider as TooltipProvider } from '@radix-ui/react-tooltip';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import App from '../../App';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import { makeArrival, makeStation } from '@test/fixtures';
import { stationInfoQueryOptions } from '@lib/busQueries';
import { stationPath } from '@features/selection/paths';
import type { BusStation } from '@shared/types/bus';

import { useSelectionStore } from '@features/selection/selectionStore';
vi.mock('@features/map/useKakaoMap', () => ({
  useKakaoMap: () => ({ map: null, searchCenter: null, canShowStations: true }),
}));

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
  expect(screen.queryByRole('button', { name: /즐겨찾기 1/ })).toBeNull();
  resize(true);
  expect(screen.getByRole('button', { name: /즐겨찾기 1/ })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  expect(screen.queryByRole('complementary')).toBeNull();
});

it('같은 정류장을 다시 선택하면 열린 즐겨찾기 목록에서 도착 정보로 돌아간다', async () => {
  const station = makeStation({ id: '123' });
  useSelectionStore.getState().selectStation(station);
  useFavoritesStore.getState().add(station, makeArrival());
  const user = openDashboard(station);
  await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
  expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

  act(() => useSelectionStore.getState().selectStation(station));
  expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  expect(screen.getByRole('button', { name: /즐겨찾기 1/ })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});

it('모바일 정류장 시트에서 즐겨찾기 탭으로 전환할 수 있다', async () => {
  viewport.matches = false;
  const station = makeStation({ id: '123' });
  const user = openDashboard(station);
  expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  screen.getByRole('tab', { name: '버스 상세' }).focus();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: '즐겨찾기' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
});
