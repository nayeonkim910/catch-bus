import { act, renderHook } from '@testing-library/react';
import { useCurrentLocation } from './useCurrentLocation';

it('권한이 연속으로 거부되면 마지막 시도부터 안내를 다시 표시하고, 허용 후 한 번의 재시도로 복구한다', () => {
  vi.useFakeTimers();
  const getPosition = vi.fn<Geolocation['getCurrentPosition']>();
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: getPosition } });
  try {
    const { result } = renderHook(useCurrentLocation);
    const denied: GeolocationPositionError = {
      code: 1,
      message: '',
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    };
    const denyRequest: Geolocation['getCurrentPosition'] = (_success, fail) => fail?.(denied);
    const coordinates = { latitude: 37, longitude: 127 };
    getPosition
      .mockImplementationOnce(denyRequest)
      .mockImplementationOnce(denyRequest)
      .mockImplementationOnce((success) => {
        setTimeout(() => success({ coords: coordinates } as GeolocationPosition), 0);
      });
    act(() => result.current.requestLocation());
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.requestLocation());
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.status).toBe('denied');
    expect(result.current.errorMessage).toContain('권한');
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.errorMessage).toBeNull();
    act(() => result.current.requestLocation());
    expect(result.current.status).toBe('loading');
    act(() => vi.advanceTimersByTime(0));
    expect(result.current.status).toBe('success');
    expect(result.current.coordinates).toEqual(coordinates);
    expect(getPosition).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
