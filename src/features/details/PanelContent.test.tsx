import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { getRouteStations, getStationArrivals } from '@lib/busApi';
import type { BusArrival } from '@shared/types/bus';
import { makeArrival, makeStation } from '@test/fixtures';
import { PanelContent } from './PanelContent';
import { StationArrivalsView } from './arrivals/StationArrivalsView';

vi.mock(import('@lib/busApi'), async (importOriginal) => ({
  ...(await importOriginal()),
  getRouteStations: vi.fn(),
  getStationArrivals: vi.fn(),
}));

const station = makeStation();
const updatedAt = '2026-07-25T10:00:00.000Z';
const readArrivals = vi.mocked(getStationArrivals);

function response(arrivals: BusArrival[]) {
  return { data: { arrivals }, meta: { updatedAt } };
}

function renderPanel() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const panel = (isFavoritesView: boolean) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Routes>
          <Route
            element={
              <PanelContent
                station={station}
                isFavoritesView={isFavoritesView}
                favoriteCount={0}
                onClose={vi.fn()}
              />
            }
          >
            <Route index element={<StationArrivalsView />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  const view = render(panel(false));
  return { queryClient, unmount: view.unmount, showFavorites: () => view.rerender(panel(true)) };
}

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

it('API 시각이 역행해도 마지막 조회 성공 시각을 표시한다', async () => {
  const user = userEvent.setup();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-25T22:47:59'));
  readArrivals
    .mockResolvedValueOnce(response([makeArrival({ updatedAt: '2026-07-25 22:48:52' })]))
    .mockResolvedValueOnce(response([makeArrival({ updatedAt: '2026-07-25 22:47:59' })]));
  renderPanel();

  expect(await screen.findByText('22:47 갱신')).toBeVisible();
  vi.setSystemTime(new Date('2026-07-25T22:48:01'));
  await user.click(screen.getByRole('button', { name: '도착 정보 새로고침' }));
  expect(await screen.findByText('22:48 갱신')).toBeVisible();
});

it('재조회에 실패해도 마지막 도착 정보와 펼친 상세 노선을 유지한다', async () => {
  const user = userEvent.setup();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-25T22:47:00'));
  let rejectRefresh!: (error: Error) => void;
  const refresh = new Promise<never>((_, reject) => {
    rejectRefresh = reject;
  });
  readArrivals
    .mockResolvedValueOnce(response([makeArrival({ updatedAt })]))
    .mockReturnValueOnce(refresh);
  vi.mocked(getRouteStations).mockResolvedValue({ data: { stations: [] }, meta: { updatedAt } });
  renderPanel();

  await user.click(await screen.findByRole('button', { name: '상세 노선' }));
  expect(screen.getByText('22:47 갱신')).toBeVisible();
  vi.setSystemTime(new Date('2026-07-25T22:48:00'));
  const refreshButton = screen.getByRole('button', { name: '도착 정보 새로고침' });
  await user.click(refreshButton);
  await waitFor(() => expect(refreshButton).toBeDisabled());

  rejectRefresh(new Error('temporary connection problem'));
  await waitFor(() => expect(refreshButton).toBeEnabled());
  expect(screen.getByText('3분 후')).toBeVisible();
  expect(screen.getByText('22:47 갱신')).toBeVisible();
  expect(screen.getByRole('heading', { name: '전체 경유 정류장' })).toBeVisible();
  expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument();
});

it('첫 조회에 문제가 생기면 재시도를 제공하고, 빈 결과를 받으면 도착 정보 없음으로 바뀐다', async () => {
  const user = userEvent.setup();
  readArrivals
    .mockRejectedValueOnce(new Error('temporary connection problem'))
    .mockResolvedValueOnce(response([]));
  renderPanel();

  const retry = await screen.findByRole('button', { name: '다시 시도' });
  expect(screen.queryByText(/갱신$/)).not.toBeInTheDocument();
  await user.click(retry);

  expect(await screen.findByText('도착 정보 없음')).toBeVisible();
  expect(screen.getByText(/갱신$/)).toBeVisible();
  expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument();
});

it('즐겨찾기로 전환하면 이전 정류장의 도착 정보를 자동 갱신하지 않는다', async () => {
  vi.useFakeTimers();
  readArrivals.mockResolvedValue(response([]));
  const { showFavorites, queryClient, unmount } = renderPanel();

  try {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    const callsBeforeSwitch = readArrivals.mock.calls.length;
    expect(callsBeforeSwitch).toBeGreaterThan(1);
    showFavorites();
    expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(readArrivals).toHaveBeenCalledTimes(callsBeforeSwitch);
  } finally {
    unmount();
    queryClient.clear();
  }
});
