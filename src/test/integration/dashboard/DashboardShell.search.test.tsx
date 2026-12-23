import { act, fireEvent, screen } from '@testing-library/react';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import { makeArrival, makeStation } from '@test/fixtures';
import { getStationInfo } from '@lib/busApi';
import { routePath, stationPath } from '@features/selection/paths';
import { openDashboard, setupDashboard } from './dashboardTestUtils';

vi.mock(import('@lib/busApi'), async (original) => ({
  ...(await original()),
  ...(await import('./dashboardFixtures')).dashboardApi,
  getStationInfo: vi.fn(),
}));

setupDashboard('desktop');

describe('검색 결과의 키보드 탐색과 닫기', () => {
  it('검색 결과에서 Tab으로 검색 영역을 벗어나면 결과만 닫힌다', async () => {
    const station = makeStation({ id: '123' });
    const user = openDashboard(station);
    const search = screen.getByRole('searchbox');
    await user.type(search, '수원역{Enter}');
    const result = await screen.findByRole('button', { name: /수원역/ });
    result.focus();
    await user.tab();

    expect(screen.getByRole('button', { name: /즐겨찾기 0/ })).toHaveFocus();
    expect(result).not.toBeInTheDocument();
    expect(search).toHaveValue('수원역');
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  });

  it('검색 결과에서 Shift+Tab으로 검색 버튼에 갔다가 돌아와도 결과를 선택할 수 있다', async () => {
    const user = openDashboard();
    await user.type(screen.getByRole('searchbox'), '수원역{Enter}');
    const result = await screen.findByRole('button', { name: /수원역/ });
    result.focus();
    await user.tab({ shift: true });
    expect(result).toBeVisible();
    await user.tab();
    expect(result).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(window.location.pathname).toBe(stationPath('456'));
  });

  it('검색 후 정류장 ×로 포커스를 옮겨 Enter를 누르면 상세를 닫는다', async () => {
    const user = openDashboard(makeStation({ id: '123' }));
    const search = screen.getByRole('searchbox');
    await user.type(search, '수원역{Enter}');
    expect(search).toHaveAttribute('aria-controls');
    act(() => screen.getByRole('button', { name: '정류장 상세 닫기' }).focus());
    await user.keyboard('{Enter}');
    expect(window.location.pathname).toBe('/');
    expect(search).not.toHaveAttribute('aria-controls');
  });

  it('검색창에서 Escape는 결과를 닫고 키를 뗀 뒤 다시 누르면 상세 패널을 닫는다', async () => {
    const station = makeStation({ id: '123' });
    const user = openDashboard(station);
    const search = screen.getByRole('searchbox');
    await user.type(search, '수원역{Enter}');
    expect(search).toHaveAttribute('aria-controls');

    fireEvent.keyDown(search, { key: 'Escape', isComposing: true });
    expect(search).toHaveAttribute('aria-controls');
    fireEvent.keyDown(search, { key: 'Escape', isComposing: false, keyCode: 229 });
    expect(search).toHaveAttribute('aria-controls');
    await user.keyboard('{Escape>}');
    fireEvent.keyDown(search, { key: 'Escape', repeat: true });
    await user.keyboard('{/Escape}');
    expect(search).not.toHaveAttribute('aria-controls');
    expect(search).toHaveFocus();
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
    expect(window.location.pathname).toBe(stationPath(station.id));

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(window.location.pathname).toBe('/');
    expect(search).toHaveValue('수원역');
  });
});

describe('즐겨찾기에서 검색 결과 선택', () => {
  it('즐겨찾기 위에서 검색 결과를 열고 닫아도 패널을 유지하고 결과 선택 시 상세로 전환한다', async () => {
    useFavoritesStore.getState().add(makeStation(), makeArrival());
    const previousStation = makeStation({ id: '123', name: '이전 정류장' });
    let previousStationWasVisible: boolean;
    const user = openDashboard(previousStation, () => {
      if (screen.queryByRole('heading', { name: previousStation.name }))
        previousStationWasVisible = true;
    });
    const search = screen.getByRole('searchbox');
    await user.type(search, '수원역{Enter}');
    const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
    await user.click(trigger);
    expect(search).toHaveValue('수원역');
    expect(search).not.toHaveAttribute('aria-controls');
    await user.click(search);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Enter}');
    const result = await screen.findByRole('button', { name: /수원역/ });
    expect(result).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('heading', { name: '즐겨찾기' })).toBeVisible();
    result.focus();
    await user.keyboard('{Escape}');
    expect(search).toHaveFocus();
    expect(search).not.toHaveAttribute('aria-controls');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Enter}');
    previousStationWasVisible = false;
    await user.click(await screen.findByRole('button', { name: /수원역/ }));
    expect(previousStationWasVisible).toBe(false);
    expect(window.location.pathname).toBe(stationPath('456'));
    expect(screen.getByRole('heading', { name: '수원역' })).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it.each(['/stops/456', '/stops/456/'])(
    '즐겨찾기에서 현재 정류장을 다시 선택하면 %s 주소를 유지하고 상세를 연다',
    async (path) => {
      const station = makeStation({ id: '456', name: '수원역' });
      useFavoritesStore.getState().add(station, makeArrival());
      vi.mocked(getStationInfo).mockResolvedValueOnce({
        data: { station },
        meta: { updatedAt: '' },
      });
      const user = openDashboard(path);
      const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
      await user.click(trigger);
      await user.type(screen.getByRole('searchbox'), '수원역{Enter}');
      await user.click(await screen.findByRole('button', { name: /수원역/ }));
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
      expect(window.location.pathname).toBe(path);
    },
  );

  it('즐겨찾기에서 현재 노선을 다시 선택하면 기록을 추가하지 않고 노선 상세를 연다', async () => {
    useFavoritesStore.getState().add(makeStation(), makeArrival());
    const user = openDashboard();
    const search = screen.getByRole('searchbox');
    await user.type(search, '7727{Enter}');
    await user.click(await screen.findByRole('button', { name: /7727/ }));
    expect(window.location.pathname).toBe(routePath('987'));
    const length = window.history.length;
    const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
    await user.click(trigger);
    await user.click(search);
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('button', { name: /7727/ }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
    expect(window.location.pathname).toBe(routePath('987'));
    expect(window.history.length).toBe(length);
  });
});
