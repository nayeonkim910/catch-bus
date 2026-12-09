import { generatePath } from 'react-router';

export const STATION_PATH = '/stops/:stationId';
export const ROUTE_PATH = '/routes/:routeId';

export function isBusId(value: string | undefined): value is string {
  return value !== undefined && /^\d{1,20}$/.test(value);
}

export function stationPath(stationId: string) {
  return generatePath(STATION_PATH, { stationId });
}

export function routePath(routeId: string) {
  return generatePath(ROUTE_PATH, { routeId });
}
