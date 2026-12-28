import {
  fireEvent,
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import * as busApi from '@lib/busApi';
import { makeStation } from '@test/fixtures';
import { routePath, stationPath } from '@features/selection/paths';
import { useSelectionStore } from '@features/selection/selectionStore';
import { makeDashboardArrival } from './dashboardFixtures';
import { clickMarker, openDashboard, resize, setupDashboard } from './dashboardTestUtils';

vi.mock(import('@lib/busApi'), async (original) => ({
  ...(await original()),
  ...(await import('./dashboardFixtures')).dashboardApi,
  getStationInfo: vi.fn(),
}));

setupDashboard('mobile');

describe('모바일 시트 열기와 접기', () => {
  it('정류장 미선택 시 시트를 펼치면 선택 방법을 안내하고 마커 선택 후에는 상세를 보여준다', async () => {
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: '시트 펼치기' }));
    const hint = screen.getByRole('heading', { name: '정류장을 선택해 주세요' });
    expect(hint).toBeVisible();
    expect(screen.getByText(/지도에서 정류장 마커를 선택하거나 상단 검색창/)).toBeVisible();

    const station = makeStation({ id: '123' });
    clickMarker(station);
    expect(hint).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  });

  it('모바일 URL의 정류장 ID로 정류장 정보와 도착 노선을 조회해 표시한다', async ({
    onTestFinished,
  }) => {
    const station = makeStation({ id: '123' });
    const arrival = makeDashboardArrival(station.id);
    const stationInfo = vi.mocked(busApi.getStationInfo);
    const arrivals = vi.spyOn(busApi, 'getStationArrivals');
    onTestFinished(() => {
      arrivals.mockRestore();
    });
    stationInfo.mockResolvedValueOnce({ data: { station }, meta: { updatedAt: '' } });

    openDashboard(stationPath(station.id));

    expect(screen.getByRole('button', { name: '정류장', pressed: true })).toBeVisible();
    expect(await screen.findByRole('heading', { name: station.name })).toBeVisible();
    expect(
      await screen.findByRole('link', { name: `${arrival.routeName}번 노선 상세` }),
    ).toBeVisible();
    expect(stationInfo.mock.calls.map(([id]) => id)).toContain(station.id);
    expect(arrivals.mock.calls.map(([id]) => id)).toContain(station.id);
  });

  it('모바일 지도에서 선택한 정류장은 Esc로 접고 같은 주소에서 다시 펼친다', async () => {
    const user = openDashboard();
    const station = makeStation({ id: '123' });
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    screen.getByRole('button', { name: '정류장 상세 닫기' }).focus();
    await user.keyboard('{Escape}');
    const handle = screen.getByRole('button', { name: '시트 펼치기' });
    expect(window.location.pathname).toBe(stationPath(station.id));
    expect(handle).toHaveFocus();
    await user.click(handle);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  });

  it('모바일 도착 카드에서 연 노선 상세는 검색 결과를 먼저 닫은 뒤 Esc로 접는다', async () => {
    const user = openDashboard(makeStation({ id: '123' }));
    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
    await user.keyboard('{Escape}');
    const handle = screen.getByRole('button', { name: '시트 펼치기' });
    await user.click(handle);

    const search = screen.getByRole('searchbox');
    await user.type(search, '수원역{Enter}');
    expect(await screen.findByRole('button', { name: /수원역/ })).toBeVisible();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: /수원역/ })).not.toBeInTheDocument();
    expect(search).not.toHaveAttribute('aria-controls');
    expect(screen.getByRole('heading', { name: /7727/ })).toBeVisible();

    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
    expect(window.location.pathname).toBe(routePath('987'));
    expect(search).toHaveFocus();
  });

  it('모바일 노선 상세의 닫기는 홈으로 이동하고 시트를 접는다', async () => {
    const user = openDashboard(routePath('987'));
    expect(await screen.findByText('기점 → 종점')).toBeVisible();
    await user.click(screen.getByRole('button', { name: '노선 상세 닫기' }));
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
  });

  it('모바일에서 정류장 상세를 닫으면 시트가 접히고 같은 마커를 누르면 다시 열린다', async () => {
    const station = makeStation({ id: '123' });
    const user = openDashboard();
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();

    await user.click(screen.getByRole('button', { name: '정류장 상세 닫기' }));

    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: station.name })).toBeNull();
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  });

  it('모바일에서 같은 정류장 검색 결과는 열린 상세를 유지하고 접힌 상세를 다시 펼친다', async () => {
    const station = makeStation({ id: '456', name: '수원역' });
    const user = openDashboard(station);
    const search = screen.getByRole('searchbox');
    const heading = screen.getByRole('heading', { name: station.name });
    const historyLength = window.history.length;

    await user.type(search, '수원역{Enter}');
    await user.click(await screen.findByRole('button', { name: /수원역/ }));
    expect(search).not.toHaveAttribute('aria-controls');
    expect(screen.getByRole('heading', { name: station.name })).toBe(heading);

    await user.click(screen.getByRole('button', { name: '시트 접기' }));
    await user.click(search);
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('button', { name: /수원역/ }));
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    expect(window.location.pathname).toBe(stationPath(station.id));
    expect(window.history.length).toBe(historyLength);
  });
});

describe('모바일 즐겨찾기와 정류장 전환', () => {
  it('모바일 홈에서 빈 즐겨찾기를 닫고 시트를 다시 펼치면 정류장 안내가 보인다', async () => {
    const user = openDashboard();
    const trigger = screen.getByRole('button', { name: '즐겨찾기 0개' });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-pressed', 'true');
    expect(within(trigger).getByText('0')).toBeVisible();
    expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
    expect(screen.getByText('저장한 노선 0개')).toBeVisible();

    await user.click(screen.getByRole('button', { name: '즐겨찾기 닫기' }));
    await user.click(screen.getByRole('button', { name: '시트 펼치기' }));
    expect(screen.getByRole('heading', { name: '정류장을 선택해 주세요' })).toBeVisible();
  });

  it('정류장에서 연 모바일 즐겨찾기를 닫으면 선택을 해제하고 홈 시트를 접는다', async () => {
    const user = openDashboard();
    clickMarker(makeStation({ id: '123' }));
    const close = screen.getByRole('button', { name: '정류장 상세 닫기' });
    await user.click(screen.getByRole('button', { name: '즐겨찾기 0개' }));
    expect(screen.getByRole('button', { name: '즐겨찾기 닫기' })).toBe(close);
    await user.click(close);
    expect(window.location.pathname).toBe('/');
    expect(useSelectionStore.getState().station).toBeNull();
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
  });

  it('노선에서 연 즐겨찾기를 닫으면 화면 너비를 바꿔도 시트가 다시 열리지 않는다', async () => {
    const user = openDashboard(routePath('987'));
    await user.click(screen.getByRole('button', { name: '즐겨찾기 0개' }));
    const historyLength = window.history.length;
    await user.click(screen.getByRole('button', { name: '즐겨찾기 닫기' }));
    expect(window.location.pathname).toBe('/');
    expect(window.history.length).toBe(historyLength);

    resize('desktop');
    resize('mobile');
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
    expect(screen.getByRole('button', { name: '정류장' })).not.toHaveFocus();
  });

  it('모바일에서 마지막 즐겨찾기를 키보드로 삭제하면 닫기 버튼에 포커스가 이동한다', async () => {
    const station = makeStation({ id: '123' });
    const arrival = makeDashboardArrival(station.id);
    useFavoritesStore.getState().add(station, arrival);
    const user = openDashboard();
    const trigger = screen.getByRole('button', { name: '즐겨찾기 1개' });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-pressed', 'true');
    expect(within(trigger).getByText('1')).toBeVisible();
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();
    expect(screen.getByRole('link', { name: `${arrival.routeName}번 노선 상세` })).toBeVisible();

    const remove = await screen.findByRole('button', { name: /즐겨찾기 삭제/, pressed: true });
    remove.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
    expect(screen.getByRole('button', { name: '즐겨찾기 닫기' })).toHaveFocus();
  });

  it('모바일에서 키보드로 즐겨찾기에서 정류장 목록으로 전환하고 시트를 접었다 다시 연다', async () => {
    const user = openDashboard();
    const trigger = screen.getByRole('button', { name: /즐겨찾기 0/ });
    trigger.focus();
    await user.keyboard('{Enter}');
    expect(trigger).toHaveFocus();
    await user.tab({ shift: true });
    const station = screen.getByRole('button', { name: '정류장' });
    expect(station).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('heading', { name: '정류장을 선택해 주세요' })).toBeVisible();
    expect(screen.queryByText('즐겨찾기가 비어있어요')).toBeNull();
    fireEvent.keyDown(station, { key: 'Escape', isComposing: true });
    expect(station).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');
    expect(station).toHaveFocus();
    expect(station).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard('{Enter}');
    expect(station).toHaveAttribute('aria-pressed', 'true');
  });

  it('모바일에서 같은 마커는 즐겨찾기와 접힘 상태를 유지하고 다른 마커는 해당 정류장을 연다', async () => {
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
});

describe('모바일 즐겨찾기에서 연 노선의 복귀', () => {
  it.each(['이전 화면 버튼', '브라우저 뒤로가기'])(
    '홈 시트 즐겨찾기에서 연 노선 상세를 %s로 복귀하면 즐겨찾기 시트를 펼친 채 보여준다',
    async (action) => {
      const station = makeStation({ id: '123' });
      useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
      const user = openDashboard();
      await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
      expect(screen.getByText('저장한 노선 1개')).toBeVisible();

      await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
      expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
      expect(window.location.pathname).toBe(routePath('987'));

      if (action === '이전 화면 버튼') {
        await user.click(screen.getByRole('button', { name: '이전 화면' }));
      } else {
        window.history.back();
      }
      await waitFor(() => expect(window.location.pathname).toBe('/'));

      expect(await screen.findByText('저장한 노선 1개')).toBeVisible();
      expect(screen.getByRole('button', { name: '시트 접기' })).toBeVisible();
      expect(screen.getByRole('button', { name: '즐겨찾기 1개' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    },
  );

  it('정류장 시트에서 연 즐겨찾기의 노선 상세를 브라우저 뒤로가기로 복귀하면 즐겨찾기 탭을 유지한다', async () => {
    const station = makeStation({ id: '123' });
    useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
    const user = openDashboard();
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();

    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();

    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe(stationPath(station.id)));

    expect(await screen.findByText('저장한 노선 1개')).toBeVisible();
    expect(screen.getByRole('button', { name: '즐겨찾기 1개' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByRole('heading', { name: station.name })).toBeNull();
  });

  it('노선 상세에서 탭으로 연 즐겨찾기의 노선 상세를 브라우저 뒤로가기로 복귀하면 즐겨찾기를 다시 보여준다', async () => {
    const station = makeStation({ id: '123' });
    useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
    const user = openDashboard(routePath('987'));
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    expect(window.location.pathname).toBe('/');
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();

    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();

    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(await screen.findByText('저장한 노선 1개')).toBeVisible();
    expect(screen.getByRole('button', { name: '즐겨찾기 1개' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

describe('모바일 시트의 방문 기록별 복원', () => {
  const station = makeStation({ id: '456', name: '수원역' });

  beforeEach(() => {
    useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
  });

  it('즐겨찾기를 보다 같은 정류장을 검색해 연 노선에서 복귀하면 정류장을 보여준다', async () => {
    const user = openDashboard();
    clickMarker(station);
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    await user.type(screen.getByRole('searchbox'), '수원역{Enter}');
    await user.click(await screen.findByRole('button', { name: /수원역/ }));
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();

    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    await user.click(await screen.findByRole('button', { name: '이전 화면' }));
    expect(await screen.findByRole('heading', { name: station.name })).toBeVisible();
    expect(screen.queryByText('저장한 노선 1개')).toBeNull();
  });

  it('정류장에서 정류장 탭을 다시 눌러도 홈으로 복귀하면 즐겨찾기를 보여준다', async () => {
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    await user.click(screen.getByRole('button', { name: '정류장' }));

    window.history.back();
    expect(await screen.findByText('저장한 노선 1개')).toBeVisible();
    expect(window.location.pathname).toBe('/');
  });

  it('즐겨찾기에서 연 정류장을 닫고 뒤로가면 즐겨찾기를 보여준다', async () => {
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    clickMarker(station);
    await user.click(screen.getByRole('button', { name: '정류장 상세 닫기' }));
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();

    window.history.back();
    expect(await screen.findByText('저장한 노선 1개')).toBeVisible();
  });

  it('접고 떠난 즐겨찾기는 접힌 채 복귀하고 펼치면 목록을 보여준다', async () => {
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    await user.click(screen.getByRole('button', { name: '시트 접기' }));
    clickMarker(station);
    const heading = screen.getByRole('heading', { name: station.name });

    window.history.back();
    await waitForElementToBeRemoved(heading);
    await user.click(screen.getByRole('button', { name: '시트 펼치기' }));
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();
  });

  it('접고 떠난 정류장은 접힌 채 복귀한다', async () => {
    const user = openDashboard(station);
    await user.click(screen.getByRole('button', { name: '시트 접기' }));
    clickMarker(makeStation({ id: '789', name: '다음 정류장' }));
    const heading = screen.getByRole('heading', { name: '다음 정류장' });

    window.history.back();
    await waitForElementToBeRemoved(heading);
    expect(window.location.pathname).toBe(stationPath(station.id));
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
  });

  it('노선에서 연 즐겨찾기를 정류장 탭으로 바꾸고 떠나면 정류장 탭과 초점으로 복귀한다', async () => {
    const user = openDashboard(routePath('987'));
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();
    await user.click(screen.getByRole('button', { name: '정류장' }));
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();

    window.history.back();
    expect(await screen.findByRole('heading', { name: '정류장을 선택해 주세요' })).toBeVisible();
    expect(screen.getByRole('button', { name: '정류장', pressed: true })).toHaveFocus();
  });

  it('노선에서 연 즐겨찾기는 데스크톱 폭을 거치면 다시 펼쳐지지 않는다', async () => {
    const user = openDashboard(routePath('987'));
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();

    resize('desktop');
    resize('mobile');
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
  });

  it('접어 둔 정류장 시트는 데스크톱 폭을 거쳐도 접힌 채 유지한다', async () => {
    const user = openDashboard(station);
    await user.click(screen.getByRole('button', { name: '시트 접기' }));

    resize('desktop');
    resize('mobile');
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
  });

  it('접힌 노선 상세는 같은 노선을 다시 검색하면 펼쳐진다', async () => {
    const user = openDashboard(routePath('987'));
    await user.click(screen.getByRole('button', { name: '시트 접기' }));
    await user.type(screen.getByRole('searchbox'), '7727{Enter}');
    await user.click(await screen.findByRole('button', { name: /7727/ }));
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
    expect(screen.getByRole('button', { name: '시트 접기' })).toBeVisible();
  });
});
