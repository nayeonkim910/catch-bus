import { act, screen, waitFor, waitForElementToBeRemoved, within } from '@testing-library/react';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import { makeArrival, makeStation } from '@test/fixtures';
import { routePath, stationPath } from '@features/selection/paths';
import { useSelectionStore } from '@features/selection/selectionStore';
import { makeDashboardArrival } from './dashboardFixtures';
import { clickMarker, openDashboard, resize, setupDashboard } from './dashboardTestUtils';

vi.mock(import('@lib/busApi'), async (original) => ({
  ...(await original()),
  ...(await import('./dashboardFixtures')).dashboardApi,
  getStationInfo: vi.fn(),
}));

setupDashboard('desktop');

describe('데스크톱 패널 닫기와 방문 기록', () => {
  it.each(['Escape', '닫기 버튼'])(
    '데스크톱 정류장 상세를 %s로 닫으면 지도 컨테이너를 유지하고 같은 마커를 다시 선택할 수 있다',
    async (action) => {
      const station = makeStation({ id: '123' });
      const user = openDashboard();
      const mapContainer = screen.getByLabelText('버스 정류장 지도');
      clickMarker(station);
      expect(screen.getByRole('heading', { name: station.name })).toBeVisible();

      if (action === 'Escape') await user.keyboard('{Escape}');
      else await user.click(screen.getByRole('button', { name: '정류장 상세 닫기' }));
      expect(window.location.pathname).toBe('/');

      expect(screen.queryByRole('complementary', { name: '상세 패널' })).toBeNull();
      expect(screen.getByLabelText('버스 정류장 지도')).toBe(mapContainer);
      clickMarker(station);
      expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    },
  );

  it.each(['Escape', '닫기 버튼'])(
    '정류장에서 연 즐겨찾기를 %s로 닫으면 전체 패널과 정류장 선택이 해제된다',
    async (action) => {
      const station = makeStation({ id: '123' });
      useFavoritesStore.getState().add(station, makeArrival());
      let stationReappeared: boolean;
      const user = openDashboard(undefined, () => {
        if (screen.queryByRole('heading', { name: station.name })) stationReappeared = true;
      });
      clickMarker(station);
      expect(window.location.pathname).toBe(stationPath(station.id));
      expect(screen.getByRole('heading', { name: station.name })).toBeVisible();

      const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
      await user.click(trigger);
      expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

      stationReappeared = false;
      if (action === 'Escape') await user.keyboard('{Escape}');
      else await user.click(screen.getByRole('button', { name: '즐겨찾기 닫기' }));

      expect(stationReappeared).toBe(false);
      expect(useSelectionStore.getState().station).toBeNull();
      expect(window.location.pathname).toBe('/');
      expect(screen.queryByRole('complementary', { name: '상세 패널' })).toBeNull();
      expect(trigger).toHaveFocus();
      clickMarker(station);
      expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    },
  );

  it.each(['Escape', '닫기 버튼'])(
    '노선 상세에서 연 즐겨찾기를 %s로 닫으면 선택과 상세 주소를 해제한다',
    async (action) => {
      const station = makeStation({ id: '123' });
      useFavoritesStore.getState().add(station, makeArrival());
      const user = openDashboard();
      clickMarker(station);
      await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
      expect(window.location.pathname).toBe(routePath('987'));
      const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
      await user.click(trigger);
      expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();
      if (action === 'Escape') await user.keyboard('{Escape}');
      else await user.click(screen.getByRole('button', { name: '즐겨찾기 닫기' }));
      expect(window.location.pathname).toBe('/');
      expect(useSelectionStore.getState().station).toBeNull();
      expect(screen.queryByRole('complementary')).toBeNull();
      expect(trigger).toHaveFocus();
    },
  );

  it('상세를 닫고 브라우저 뒤로가기를 하면 직전에 닫은 정류장을 건너뛴다', async () => {
    const first = makeStation({ id: '123', name: '첫 정류장' });
    const second = makeStation({ id: '456', name: '둘째 정류장' });
    const user = openDashboard(first);
    clickMarker(second);
    expect(screen.getByRole('heading', { name: second.name })).toBeVisible();
    await user.click(screen.getByRole('button', { name: '정류장 상세 닫기' }));
    expect(window.location.pathname).toBe('/');

    window.history.back();
    expect(await screen.findByRole('heading', { name: first.name })).toBeVisible();
    expect(window.location.pathname).toBe(stationPath(first.id));
  });
});

describe('데스크톱 즐겨찾기 표시와 상세 전환', () => {
  it('저장 항목이 없으면 추가 방법을 안내하고 검색을 시작하면 안내를 닫는다', async () => {
    const user = openDashboard();
    const trigger = screen.getByRole('button', { name: /즐겨찾기 0/ });
    await user.click(trigger);
    expect(screen.getByRole('status')).toHaveTextContent('별표');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('complementary')).toBeNull();
    await user.type(screen.getByRole('searchbox'), '수원역{Enter}');
    expect(screen.queryByText(/별표/)).not.toBeInTheDocument();
  });

  it('빈 즐겨찾기 안내는 다른 화면에 다녀오면 다시 보여주지 않는다', async () => {
    const station = makeStation({ id: '123' });
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: /즐겨찾기 0/ }));
    expect(screen.getByRole('status')).toHaveTextContent('별표');
    clickMarker(station);
    const stationHeading = screen.getByRole('heading', { name: station.name });

    window.history.back();
    await waitForElementToBeRemoved(stationHeading);
    expect(window.location.pathname).toBe('/');
    expect(screen.queryByText(/별표/)).toBeNull();
  });

  it('빈 즐겨찾기 안내는 노선을 저장하면 닫힌다', async () => {
    const user = openDashboard(makeStation({ id: '123' }));
    await user.click(screen.getByRole('button', { name: /즐겨찾기 0/ }));
    expect(screen.getByText(/별표/)).toBeVisible();

    await user.click(await screen.findByRole('button', { name: '7727번 즐겨찾기 추가' }));
    expect(screen.getByRole('button', { name: /즐겨찾기 1/ })).toBeVisible();
    expect(screen.queryByText(/별표/)).toBeNull();
  });

  it('도착 정보가 없는 마지막 즐겨찾기를 삭제해도 패널을 유지하고 닫으면 버튼으로 포커스가 돌아온다', async () => {
    const station = makeStation({ id: '123' });
    // 이 정류장의 도착 응답에는 7727번만 있다.
    const savedRoute = makeArrival({ stationId: station.id, routeId: '360', routeName: '360' });
    useFavoritesStore.getState().add(station, savedRoute);
    const user = openDashboard();
    const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
    expect(within(trigger).getByText('1')).toBeVisible();
    await user.click(trigger);
    const close = screen.getByRole('button', { name: '즐겨찾기 닫기' });
    expect(close).toHaveFocus();
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();
    expect(await screen.findByText('도착 정보 없음')).toBeVisible();
    await user.click(screen.getByRole('button', { name: '360번 즐겨찾기 삭제' }));
    expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
    expect(screen.getByText('저장한 노선 0개')).toBeVisible();
    expect(close).toHaveFocus();
    expect(trigger).toHaveAccessibleName('즐겨찾기 0개');
    expect(within(trigger).getByText('0')).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('검색창에 입력 중 즐겨찾기가 비어도 검색 포커스를 유지한다', async () => {
    useFavoritesStore.getState().add(makeStation(), makeArrival());
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
    const search = screen.getByRole('searchbox');
    await user.type(search, '수원');
    act(() => useFavoritesStore.setState({ favorites: [] }));
    expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
    expect(search).toHaveFocus();
  });

  it('정류장과 즐겨찾기 전환 시 닫기 버튼을 유지하고 복귀한 정류장 카드는 접어 표시한다', async () => {
    const station = makeStation({ id: '123' });
    useFavoritesStore.getState().add(station, makeArrival());
    const user = openDashboard(station);
    const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
    const panel = screen.getByRole('complementary');
    const close = screen.getByRole('button', { name: '정류장 상세 닫기' });
    const details = await screen.findByRole('button', { name: '상세 노선' });
    await user.click(details);
    expect(details).toHaveAttribute('aria-expanded', 'true');

    await user.click(trigger);
    expect(screen.getByRole('complementary')).toBe(panel);
    expect(screen.getByRole('button', { name: '즐겨찾기 닫기' })).toBe(close);
    expect(close).toHaveFocus();
    expect(screen.queryByRole('button', { name: '도착 정보 새로고침' })).toBeNull();
    expect(details).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

    await user.click(trigger);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    expect(screen.getByRole('button', { name: '정류장 상세 닫기' })).toBe(close);
    expect(screen.getByRole('button', { name: '도착 정보 새로고침' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '상세 노선' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(window.location.pathname).toBe(stationPath(station.id));
  });

  it('노선과 즐겨찾기 전환 시 닫기 버튼은 유지하고 노선 정보와 이전 화면 버튼은 함께 전환한다', async () => {
    useFavoritesStore.getState().add(makeStation(), makeArrival());
    const user = openDashboard(routePath('987'));
    expect(await screen.findByRole('heading', { name: /7727.*고양/ })).toBeVisible();
    expect(screen.getByText('기점 → 종점')).toBeVisible();
    const close = screen.getByRole('button', { name: '노선 상세 닫기' });
    const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
    await user.click(trigger);
    expect(screen.getByRole('button', { name: '즐겨찾기 닫기' })).toBe(close);
    expect(screen.queryByRole('region', { name: '노선 상세' })).toBeNull();
    expect(screen.queryByRole('button', { name: '이전 화면' })).toBeNull();
    expect(screen.queryByText('기점 → 종점')).toBeNull();
    expect(window.location.pathname).toBe(routePath('987'));
    await user.click(trigger);
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
    expect(screen.getByRole('button', { name: '노선 상세 닫기' })).toBe(close);
    expect(window.location.pathname).toBe(routePath('987'));
    await user.click(screen.getByRole('button', { name: '이전 화면' }));
    expect(window.location.pathname).toBe('/');
  });

  it('정류장에서 연 노선의 이전 화면은 정류장으로 돌아가고 닫기는 선택을 해제한다', async () => {
    const station = makeStation({ id: '123' });
    const user = openDashboard();
    clickMarker(station);
    const close = screen.getByRole('button', { name: '정류장 상세 닫기' });
    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    expect(screen.getByRole('button', { name: '노선 상세 닫기' })).toBe(close);
    expect(screen.queryByRole('button', { name: '도착 정보 새로고침' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '이전 화면' }));
    expect(await screen.findByRole('heading', { name: station.name })).toBeVisible();
    expect(window.location.pathname).toBe(stationPath(station.id));
    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    await user.click(screen.getByRole('button', { name: '노선 상세 닫기' }));
    expect(window.location.pathname).toBe('/');
    expect(useSelectionStore.getState().station).toBeNull();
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

  it('모바일 폭을 거쳐 돌아오면 즐겨찾기 목록이 다시 열리지 않는다', async () => {
    useFavoritesStore.getState().add(makeStation(), makeArrival());
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
    expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

    resize('mobile');
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.getByRole('button', { name: /즐겨찾기 1/ })).toBeVisible();
    resize('desktop');
    expect(screen.getByRole('button', { name: /즐겨찾기 1/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByRole('complementary')).toBeNull();
  });
});

describe('데스크톱 즐겨찾기에서 연 노선의 복귀', () => {
  it.each(['이전 화면 버튼', '브라우저 뒤로가기'])(
    '홈에서 연 즐겨찾기의 노선 상세를 %s로 복귀하면 즐겨찾기 목록을 다시 보여준다',
    async (action) => {
      const station = makeStation({ id: '123' });
      useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
      const user = openDashboard();
      await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
      expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

      await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
      expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
      expect(window.location.pathname).toBe(routePath('987'));

      if (action === '이전 화면 버튼') {
        await user.click(screen.getByRole('button', { name: '이전 화면' }));
      } else {
        window.history.back();
      }
      await waitFor(() => expect(window.location.pathname).toBe('/'));

      expect(await screen.findByRole('heading', { name: '즐겨찾기' })).toBeVisible();
      expect(screen.getByText('저장한 노선 1개')).toBeVisible();
    },
  );

  it('정류장 상세 위에서 연 즐겨찾기의 노선 상세를 브라우저 뒤로가기로 복귀하면 정류장이 아니라 즐겨찾기 목록을 보여준다', async () => {
    const station = makeStation({ id: '123' });
    useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
    const user = openDashboard();
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
    expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();

    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
    expect(window.location.pathname).toBe(routePath('987'));

    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe(stationPath(station.id)));

    expect(await screen.findByRole('heading', { name: '즐겨찾기' })).toBeVisible();
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();
    expect(screen.queryByRole('heading', { name: station.name })).toBeNull();
  });

  it('즐겨찾기에서 연 정류장을 다시 검색해도 뒤로가면 즐겨찾기 목록을 보여준다', async () => {
    const station = makeStation({ id: '456', name: '수원역' });
    useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: /즐겨찾기 1/ }));
    clickMarker(station);
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    await user.type(screen.getByRole('searchbox'), '수원역{Enter}');
    await user.click(await screen.findByRole('button', { name: /수원역/ }));

    window.history.back();
    expect(await screen.findByRole('heading', { name: '즐겨찾기' })).toBeVisible();
    expect(window.location.pathname).toBe('/');
  });
});
