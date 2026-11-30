import {
  focusManager,
  QueryClient,
  QueryClientProvider,
  type UseQueryResult,
} from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type PropsWithChildren } from 'react';
import { getStationArrivals } from '@lib/busApi';
import { buildFavoriteArrivals, useFavoriteArrivals } from './useFavoriteArrivals';
import { makeArrival, makeFavorite, makeStation, makeVehicle } from '@test/fixtures';
import type { BusArrival } from '@shared/types/bus';

vi.mock(import('@lib/busApi'), async (importOriginal) => ({
  ...(await importOriginal()),
  getStationArrivals: vi.fn(),
}));

type StationResult = UseQueryResult<BusArrival[]>;

function stationResult(fields: Pick<StationResult, 'data' | 'isError'>): StationResult {
  return {
    isLoading: false,
    ...fields,
  } as StationResult;
}

describe('buildFavoriteArrivals', () => {
  it('같은 노선을 저장한 두 정류장의 도착정보와 갱신 오류를 섞지 않는다', () => {
    const routeId = 'R360';
    const firstStation = makeStation({ id: 'S1' });
    const secondStation = makeStation({ id: 'S2' });
    const firstFavorite = makeFavorite({ id: 'S1:R360', station: firstStation, routeId });
    const secondFavorite = makeFavorite({ id: 'S2:R360', station: secondStation, routeId });
    const firstArrival = makeArrival({ stationId: firstStation.id, routeId });
    const secondArrival = makeArrival({ stationId: secondStation.id, routeId });

    const arrivals = buildFavoriteArrivals(
      [firstStation.id, secondStation.id],
      [
        stationResult({ data: [firstArrival], isError: false }),
        stationResult({ data: [secondArrival], isError: true }),
      ],
    );

    expect(arrivals.getEntry(firstFavorite)).toMatchObject({
      arrival: firstArrival,
      isError: false,
    });
    expect(arrivals.getEntry(secondFavorite)).toMatchObject({
      arrival: secondArrival,
      isError: true,
    });
  });
});

describe('useFavoriteArrivals 자동 갱신', () => {
  it('화면이 활성 상태일 때 같은 정류장의 두 즐겨찾기를 30초 뒤 한 요청으로 갱신한다', async () => {
    vi.useFakeTimers();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
    });
    const station = makeStation();
    const favorites = ['R360', 'R402'].map((routeId) =>
      makeFavorite({ id: `${station.id}:${routeId}`, station, routeId }),
    );
    const [first, second] = favorites;
    const readArrivals = vi.mocked(getStationArrivals);
    const response = (firstSeats: number, secondSeats: number) => ({
      data: {
        arrivals: [
          makeArrival({
            routeId: first.routeId,
            first: makeVehicle({ remainingSeats: firstSeats }),
          }),
          makeArrival({
            routeId: second.routeId,
            first: makeVehicle({ remainingSeats: secondSeats }),
          }),
        ],
      },
      meta: { updatedAt: '2026-11-30T09:00:00+09:00' },
    });
    readArrivals.mockResolvedValueOnce(response(12, 7)).mockResolvedValueOnce(response(0, 4));

    const { result, unmount } = renderHook(() => useFavoriteArrivals(favorites), {
      wrapper: ({ children }: PropsWithChildren) =>
        createElement(QueryClientProvider, { client: queryClient }, children),
    });

    try {
      focusManager.setFocused(true);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });

      expect(readArrivals).toHaveBeenCalledTimes(1);
      expect(result.current.getEntry(first).arrival?.first?.remainingSeats).toBe(12);
      expect(result.current.getEntry(second).arrival?.first?.remainingSeats).toBe(7);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(29_998);
      });
      expect(readArrivals).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });
      expect(readArrivals.mock.calls.map(([stationId]) => stationId)).toEqual([
        station.id,
        station.id,
      ]);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });
      expect(result.current.getEntry(first).arrival?.first?.remainingSeats).toBe(0);
      expect(result.current.getEntry(second).arrival?.first?.remainingSeats).toBe(4);

      focusManager.setFocused(false);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000);
      });
      expect(readArrivals).toHaveBeenCalledTimes(2);
    } finally {
      unmount();
      queryClient.clear();
      focusManager.setFocused(undefined);
      readArrivals.mockReset();
      vi.useRealTimers();
    }
  });
});
