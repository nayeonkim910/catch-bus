import { screen, waitFor } from '@testing-library/react';
import { routePath, stationPath } from '@features/selection/paths';
import { makeStation } from '@test/fixtures';
import { clickMarker, markerStationIds, openDashboard, setupDashboard } from './dashboardTestUtils';

const stops = vi.hoisted(() => ({
  first: { id: '201', name: '종합운동장' },
  second: { id: '202', name: '시청앞' },
  // 노선이 두 번 지나는 정류장
  twice: { id: '203', name: '경복대' },
}));

vi.mock(import('@lib/busApi'), async (original) => {
  const { makeArrival, makeStation } = await import('@test/fixtures');
  const meta = { updatedAt: '2026-12-20T05:57:00Z' };

  return {
    ...(await original()),
    ...(await import('./dashboardFixtures')).dashboardApi,
    getStationInfo: vi.fn(async (stationId: string) => ({
      data: { station: makeStation(Object.values(stops).find((stop) => stop.id === stationId)) },
      meta,
    })),
    getRouteStations: async () => ({
      data: {
        stations: [stops.first, stops.second, stops.twice, stops.twice].map((stop, index) => ({
          ...makeStation(stop),
          sequence: index + 1,
          turnSequence: null,
          isTurnStation: false,
        })),
      },
      meta,
    }),
    // 정류장마다 방면을 다르게 해 도착 정보가 누른 정류장의 것인지 구별한다.
    getStationArrivals: async (stationId: string) => ({
      data: {
        arrivals: [
          makeArrival({
            routeId: '987',
            destinationName: stationId === stops.second.id ? '광화문' : '다른 곳',
          }),
        ],
      },
      meta,
    }),
  };
});

setupDashboard('desktop');

describe('노선 화면에서 경유 정류장 선택', () => {
  it('경유 행을 누르면 그 행만 선택되고 노선 화면에 머문다', async () => {
    const user = openDashboard(routePath('987'));
    const row = await screen.findByRole('button', { name: /시청앞/ });
    await user.click(row);
    expect(row).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /종합운동장/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('정류장 상세 링크는 선택한 행에만 있고 그 정류장의 도착 정보를 연다', async () => {
    const user = openDashboard(routePath('987'));
    const row = await screen.findByRole('button', { name: /시청앞/ });
    await user.click(row);
    expect(screen.getAllByRole('link', { name: /정류장 상세/ })).toHaveLength(1);
    await user.click(screen.getByRole('link', { name: '시청앞 정류장 상세' }));
    expect(await screen.findByRole('heading', { name: '시청앞' })).toBeVisible();
    expect(await screen.findByText('광화문 방면')).toBeVisible();
  });

  it('정류장 상세에서 뒤로 가면 선택한 행이 그대로 선택되어 있다', async () => {
    const user = openDashboard(routePath('987'));
    await user.click(await screen.findByRole('button', { name: /시청앞/ }));
    await user.click(screen.getByRole('link', { name: '시청앞 정류장 상세' }));
    expect(await screen.findByRole('heading', { name: '시청앞' })).toBeVisible();
    window.history.back();
    expect(await screen.findByRole('button', { name: /시청앞/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('경유 행을 선택한 뒤에도 이전 화면 버튼은 출발한 정류장으로 돌아간다', async () => {
    const user = openDashboard(stationPath(stops.second.id));
    await user.click(await screen.findByRole('link', { name: /노선 상세/ }));
    await user.click(await screen.findByRole('button', { name: /종합운동장/ }));
    await user.click(screen.getByRole('button', { name: '이전 화면' }));
    expect(await screen.findByRole('heading', { name: '시청앞' })).toBeVisible();
  });

  it('노선 화면의 지도에는 경유 정류장을 넘기고 같은 정류장은 하나로 합친다', async () => {
    openDashboard(routePath('987'));
    await waitFor(() =>
      expect(markerStationIds()).toEqual([stops.first.id, stops.second.id, stops.twice.id]),
    );
  });

  it('경유 핀을 누르면 노선 화면에 머물고, 두 번 지나는 정류장은 순번이 늦은 행이 선택된다', async () => {
    openDashboard(routePath('987'));
    const rows = await screen.findAllByRole('button', { name: /경복대/ });
    clickMarker(makeStation(stops.twice));
    expect(rows[0]).toHaveAttribute('aria-pressed', 'false');
    expect(rows[1]).toHaveAttribute('aria-pressed', 'true');
  });

  it('이미 선택된 정류장의 핀을 눌러도 선택한 행이 바뀌지 않는다', async () => {
    const user = openDashboard(routePath('987'));
    const rows = await screen.findAllByRole('button', { name: /경복대/ });
    await user.click(rows[0]);
    clickMarker(makeStation(stops.twice));
    expect(rows[0]).toHaveAttribute('aria-pressed', 'true');
  });

  it('도착 카드에서 펼친 경유 목록의 행은 누를 수 없다', async () => {
    const user = openDashboard(stationPath(stops.second.id));
    await user.click(await screen.findByRole('button', { name: '상세 노선' }));
    expect(await screen.findByText('종합운동장')).toBeVisible();
    expect(screen.queryByRole('button', { name: /종합운동장/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /종합운동장/ })).toBeNull();
  });
});
