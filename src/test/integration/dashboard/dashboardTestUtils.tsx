import { Profiler } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider as TooltipProvider } from '@radix-ui/react-tooltip';
import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useStationMarkers } from '@features/map/useMapMarkers';
import { useFavoritesStore } from '@features/favorites/favoritesStore';
import { useSelectionStore } from '@features/selection/selectionStore';
import { stationPath } from '@features/selection/paths';
import { getStationInfo } from '@lib/busApi';
import { stationInfoQueryOptions } from '@lib/busQueries';
import type { BusStation } from '@shared/types/bus';
import { BrowserRouter } from 'react-router';
import App from '../../../App';

vi.mock('@features/map/useKakaoMap', () => ({
  useKakaoMap: () => ({ map: null, searchCenter: null, canShowStations: true }),
}));

vi.mock(import('@features/map/useMapMarkers'), async (original) => ({
  ...(await original()),
  useStationMarkers: vi.fn(),
}));

type Viewport = 'desktop' | 'mobile';
let viewport: EventTarget & { matches: boolean };

export function setupDashboard(initialViewport: Viewport) {
  beforeEach(() => {
    viewport = Object.assign(new EventTarget(), { matches: initialViewport === 'desktop' });
    vi.stubGlobal('matchMedia', () => viewport);
    useFavoritesStore.setState({ favorites: [] });
    useSelectionStore.setState({ station: null, selectionSeq: 0 });
  });

  afterEach(() => {
    vi.mocked(getStationInfo).mockReset();
    vi.mocked(useStationMarkers).mockClear();
    vi.unstubAllGlobals();
  });
}

export function resize(size: Viewport) {
  act(() => {
    viewport.matches = size === 'desktop';
    viewport.dispatchEvent(new Event('change'));
  });
}

export function markerStationIds() {
  return vi.mocked(useStationMarkers).mock.lastCall?.[0].stations?.map((station) => station.id);
}

export function clickMarker(station: BusStation) {
  const markers = vi.mocked(useStationMarkers).mock.lastCall;
  if (!markers) throw new Error('지도 마커가 준비되지 않았습니다');
  act(() => markers[0].onStationSelect(station));
}

export function openDashboard(stationOrPath?: BusStation | string, onCommit?: () => void) {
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
