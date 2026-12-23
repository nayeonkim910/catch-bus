import { makeArrival, makeStation } from '@test/fixtures';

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

export function makeDashboardArrival(stationId: string) {
  return makeArrival({ stationId, routeId: route.id, routeName: route.name });
}

const meta = { updatedAt: '2026-12-20T05:57:00Z' };

export const dashboardApi = {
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
} satisfies Partial<typeof import('@lib/busApi')>;
