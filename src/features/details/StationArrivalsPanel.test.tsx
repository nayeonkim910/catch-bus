import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { getRouteStations, getStationArrivals } from '@lib/busApi';
import { stationArrivalsQueryOptions } from '@lib/busQueries';
import type { BusArrival } from '@shared/types/bus';
import { makeArrival, makeStation } from '@test/fixtures';
import { StationArrivalsPanel } from './StationArrivalsPanel';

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
  const view = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <StationArrivalsPanel station={station} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { queryClient, unmount: view.unmount };
}

afterEach(() => {
  vi.resetAllMocks();
});

it('재조회에 실패해도 마지막 도착 정보와 펼친 상세 노선을 유지한다', async () => {
  vi.useFakeTimers();
  readArrivals
    .mockResolvedValueOnce(response([makeArrival({ updatedAt })]))
    .mockRejectedValueOnce(new Error('temporary connection problem'));
  vi.mocked(getRouteStations).mockResolvedValue({ data: { stations: [] }, meta: { updatedAt } });
  const { queryClient, unmount } = renderPanel();

  try {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    fireEvent.click(screen.getByRole('button', { name: '상세 노선' }));
    const lastUpdated = screen.getByText(/기준$/).textContent;

    const { queryKey } = stationArrivalsQueryOptions(station.id);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '도착 정보 새로고침' }));
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(queryClient.getQueryState(queryKey)?.status).toBe('error');
    expect(screen.getByText('3분 후')).toBeVisible();
    expect(screen.getByText(/기준$/).textContent).toBe(lastUpdated);
    expect(screen.getByRole('heading', { name: '전체 경유 정류장' })).toBeVisible();
    expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument();
  } finally {
    unmount();
    queryClient.clear();
    vi.useRealTimers();
  }
});

it('첫 조회에 문제가 생기면 재시도를 제공하고, 빈 결과를 받으면 도착 정보 없음으로 바뀐다', async () => {
  readArrivals
    .mockRejectedValueOnce(new Error('temporary connection problem'))
    .mockResolvedValueOnce(response([]));
  renderPanel();

  const retry = await screen.findByRole('button', { name: '다시 시도' });
  fireEvent.click(retry);

  expect(await screen.findByText('도착 정보 없음')).toBeVisible();
  expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument();
});
