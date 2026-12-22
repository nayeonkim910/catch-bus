import { Profiler } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider as TooltipProvider } from '@radix-ui/react-tooltip';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router';
import { useStationMarkers } from '@features/map/useMapMarkers';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import { makeArrival, makeStation } from '@test/fixtures';
import { getStationInfo } from '@lib/busApi';
import { stationInfoQueryOptions } from '@lib/busQueries';
import { routePath, stationPath } from '@features/selection/paths';
import type { BusStation } from '@shared/types/bus';
import { useSelectionStore } from '@features/selection/selectionStore';
import App from '../../App';

const route = {
  id: '987',
  name: '7727',
  typeCode: 11,
  typeName: '일반',
  regionName: '고양',
  adminName: '고양',
  startStationId: '123',
  startStationName: '기점',
  endStationId: '456',
  endStationName: '종점',
};

function makeDashboardArrival(stationId: string) {
  return makeArrival({ stationId, routeId: route.id, routeName: route.name });
}

vi.mock(import('@lib/busApi'), async (importOriginal) => {
  const meta = { updatedAt: '2026-12-20T05:57:00Z' };
  return {
    ...(await importOriginal()),
    getStationInfo: vi.fn(),
    searchBusRoutes: async (query) => ({
      data: { routes: query === route.name ? [route] : [] },
      meta,
    }),
    searchStations: async (query) => ({
      data: { stations: query === '수원역' ? [makeStation({ id: '456', name: '수원역' })] : [] },
      meta,
    }),
    getRouteInfo: async () => ({
      data: {
        route: {
          ...route,
          companyName: null,
          companyTel: null,
          startMobileNo: null,
          endMobileNo: null,
          upFirstTime: null,
          upLastTime: null,
          downFirstTime: null,
          downLastTime: null,
          peakIntervalMinutes: null,
          offPeakIntervalMinutes: null,
        },
      },
      meta,
    }),
    getRouteStations: async () => ({ data: { stations: [] }, meta }),
    getRouteLine: async () => ({ data: { points: [] }, meta }),
    getBusLocations: async () => ({ data: { locations: [] }, meta }),
    getStationArrivals: async (stationId) => {
      const arrival = makeDashboardArrival(stationId);
      return { data: { arrivals: [arrival] }, meta: { updatedAt: arrival.updatedAt } };
    },
  };
});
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

function openDashboard(stationOrPath?: BusStation | string, onCommit?: () => void) {
  const user = userEvent.setup();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } });
  let path = '/';
  if (typeof stationOrPath === 'string') path = stationOrPath;
  else if (stationOrPath) {
    path = stationPath(stationOrPath.id);
    client.setQueryData(stationInfoQueryOptions(stationOrPath.id).queryKey, stationOrPath);
  }
  window.history.replaceState(null, '', path);
  render(
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <TooltipProvider>
          {onCommit ? (
            <Profiler id="panel" onRender={onCommit}>
              <App />
            </Profiler>
          ) : (
            <App />
          )}
        </TooltipProvider>
      </BrowserRouter>
    </QueryClientProvider>,
  );
  return user;
}

let viewport: EventTarget & { matches: boolean };
beforeEach(() => {
  viewport = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', () => viewport);
  useFavoritesStore.setState({ favorites: [] });
  useSelectionStore.setState({ station: null, selectionSeq: 0 });
});
afterEach(() => {
  vi.mocked(getStationInfo).mockReset();
  vi.unstubAllGlobals();
});

function resize(desktop: boolean) {
  act(() => {
    viewport.matches = desktop;
    viewport.dispatchEvent(new Event('change'));
  });
}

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

  it('도착 정보가 없는 마지막 즐겨찾기를 삭제해도 패널을 유지하고 닫으면 버튼으로 포커스가 돌아온다', async () => {
    useFavoritesStore.getState().add(makeStation(), makeArrival());
    const user = openDashboard();
    const trigger = screen.getByRole('button', { name: /즐겨찾기 1/ });
    expect(within(trigger).getByText('1')).toBeVisible();
    await user.click(trigger);
    const close = screen.getByRole('button', { name: '즐겨찾기 닫기' });
    expect(close).toHaveFocus();
    expect(screen.getByText('저장한 노선 1개')).toBeVisible();
    expect(await screen.findByText('도착 정보 없음')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /즐겨찾기 삭제/ }));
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
});

describe('모바일 시트 열기와 접기', () => {
  it('정류장 미선택 시 시트를 펼치면 선택 방법을 안내하고 마커 선택 후에는 상세를 보여준다', async () => {
    viewport.matches = false;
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

  it('모바일에서 정류장 URL로 직접 진입하면 정류장 목록과 해당 정류장 이름이 보인다', () => {
    viewport.matches = false;
    const station = makeStation({ id: '123' });
    openDashboard(station);
    expect(screen.getByRole('button', { name: '정류장', pressed: true })).toBeVisible();
    expect(screen.getByRole('heading', { name: station.name })).toBeVisible();
  });

  it('모바일 지도에서 선택한 정류장은 Esc로 접고 같은 주소에서 다시 펼친다', async () => {
    viewport.matches = false;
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
    viewport.matches = false;
    const user = openDashboard(makeStation({ id: '123' }));
    await user.click(await screen.findByRole('link', { name: '7727번 노선 상세' }));
    expect(await screen.findByRole('heading', { name: /7727/ })).toBeVisible();
    await user.keyboard('{Escape}');
    const handle = screen.getByRole('button', { name: '시트 펼치기' });
    await user.click(handle);

    const search = screen.getByRole('searchbox');
    await user.type(search, '수원역{Enter}{Escape}');
    expect(search).not.toHaveAttribute('aria-controls');
    expect(screen.getByRole('heading', { name: /7727/ })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
    expect(window.location.pathname).toBe(routePath('987'));
    expect(search).toHaveFocus();
  });

  it('모바일 노선 상세의 닫기는 홈으로 이동하고 시트를 접는다', async () => {
    viewport.matches = false;
    const user = openDashboard(routePath('987'));
    expect(await screen.findByText('기점 → 종점')).toBeVisible();
    await user.click(screen.getByRole('button', { name: '노선 상세 닫기' }));
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
  });

  it('모바일에서 정류장 상세를 닫으면 시트가 접히고 같은 마커를 누르면 다시 열린다', async () => {
    viewport.matches = false;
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
    viewport.matches = false;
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
  it.each([0, 1])('모바일 홈에서 즐겨찾기 %i건을 누르면 해당 목록을 바로 연다', async (count) => {
    viewport.matches = false;
    const station = makeStation({ id: '123' });
    const arrival = makeDashboardArrival(station.id);
    if (count) useFavoritesStore.getState().add(station, arrival);
    const user = openDashboard();
    const trigger = screen.getByRole('button', { name: `즐겨찾기 ${count}개` });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-pressed', 'true');
    expect(within(trigger).getByText(String(count))).toBeVisible();
    if (count) {
      expect(screen.getByRole('link', { name: `${arrival.routeName}번 노선 상세` })).toBeVisible();
    } else {
      expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
    }
    expect(screen.getByText(`저장한 노선 ${count}개`)).toBeVisible();
    await user.click(screen.getByRole('button', { name: '즐겨찾기 닫기' }));
    await user.click(screen.getByRole('button', { name: '시트 펼치기' }));
    expect(screen.getByRole('heading', { name: '정류장을 선택해 주세요' })).toBeVisible();
  });

  it('정류장에서 연 모바일 즐겨찾기를 닫으면 선택을 해제하고 홈 시트를 접는다', async () => {
    viewport.matches = false;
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
    viewport.matches = false;
    const user = openDashboard(routePath('987'));
    await user.click(screen.getByRole('button', { name: '즐겨찾기 0개' }));
    const historyLength = window.history.length;
    await user.click(screen.getByRole('button', { name: '즐겨찾기 닫기' }));
    expect(window.history.length).toBe(historyLength);

    resize(true);
    resize(false);
    expect(screen.getByRole('button', { name: '시트 펼치기' })).toBeVisible();
  });

  it('모바일에서 마지막 즐겨찾기를 키보드로 삭제하면 닫기 버튼에 포커스가 이동한다', async () => {
    viewport.matches = false;
    const station = makeStation({ id: '123' });
    useFavoritesStore.getState().add(station, makeDashboardArrival(station.id));
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: '즐겨찾기 1개' }));
    const remove = await screen.findByRole('button', { name: /즐겨찾기 삭제/, pressed: true });
    remove.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText('즐겨찾기가 비어있어요')).toBeVisible();
    expect(screen.getByRole('button', { name: '즐겨찾기 닫기' })).toHaveFocus();
  });

  it('모바일에서 키보드로 즐겨찾기에서 정류장 목록으로 전환하고 시트를 접었다 다시 연다', async () => {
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
});
