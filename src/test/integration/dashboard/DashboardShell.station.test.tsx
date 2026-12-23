import { act, screen } from '@testing-library/react';
import { makeStation } from '@test/fixtures';
import { getStationInfo } from '@lib/busApi';
import { stationPath } from '@features/selection/paths';
import { openDashboard, setupDashboard } from './dashboardTestUtils';

vi.mock(import('@lib/busApi'), async (original) => ({
  ...(await original()),
  ...(await import('./dashboardFixtures')).dashboardApi,
  getStationInfo: vi.fn(),
}));

setupDashboard('desktop');

describe('정류장 정보 로딩과 오류 처리', () => {
  it('정류장 정보를 받기 전에 닫으면 늦게 온 응답이 패널을 다시 열지 않는다', async () => {
    let respond!: () => void;
    vi.mocked(getStationInfo).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          respond = () =>
            resolve({ data: { station: makeStation({ id: '123' }) }, meta: { updatedAt: '' } });
        }),
    );
    const user = openDashboard('/stops/123');
    await user.click(screen.getByRole('button', { name: '정류장 상세 닫기' }));
    expect(window.location.pathname).toBe('/');
    await act(async () => respond());
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('정류장 정보 조회가 실패한 뒤에도 닫기 버튼으로 홈에 복귀한다', async () => {
    vi.mocked(getStationInfo).mockRejectedValue(new Error('network error'));
    const user = openDashboard('/stops/123');
    expect(await screen.findByRole('button', { name: '다시 불러오기' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: '정류장 상세 닫기' }));
    expect(window.location.pathname).toBe('/');
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('정류장 조회를 재시도해도 같은 닫기 버튼을 유지하고 성공 후에만 도착 새로고침을 표시한다', async () => {
    const station = makeStation({ id: '123' });
    vi.mocked(getStationInfo).mockRejectedValue(new Error('network error'));
    const user = openDashboard(stationPath(station.id));
    const close = screen.getByRole('button', { name: '정류장 상세 닫기' });
    const retry = await screen.findByRole('button', { name: '다시 불러오기' });
    expect(close).toBeVisible();
    expect(screen.queryByRole('button', { name: '도착 정보 새로고침' })).toBeNull();

    vi.mocked(getStationInfo).mockResolvedValue({ data: { station }, meta: { updatedAt: '' } });
    await user.click(retry);
    expect(await screen.findByRole('heading', { name: station.name })).toBeVisible();
    expect(screen.getByRole('button', { name: '정류장 상세 닫기' })).toBe(close);
    expect(screen.getByRole('button', { name: '도착 정보 새로고침' })).toBeVisible();
  });
});
