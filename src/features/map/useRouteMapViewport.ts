import { useEffect, useRef, type RefObject } from 'react';
import type { RouteLinePoint } from '@shared/types/bus';

const MAP_MARGIN = 32;
const MAP_TOP_PADDING = 64;

export function useRouteMapViewport(
  map: kakao.maps.Map | null,
  routeId: string | undefined,
  points: RouteLinePoint[] | undefined,
  detailsPanelRef: RefObject<HTMLElement | null>,
) {
  const fittedRoute = useRef<{ map: kakao.maps.Map; routeId: string } | null>(null);

  useEffect(() => {
    if (!map || !routeId || !points?.length) {
      fittedRoute.current = null;
      return;
    }

    if (fittedRoute.current?.map === map && fittedRoute.current.routeId === routeId) return;

    const bounds = new kakao.maps.LatLngBounds();
    for (const { latitude, longitude } of points) {
      bounds.extend(new kakao.maps.LatLng(latitude, longitude));
    }

    const panel = detailsPanelRef.current;
    const panelRight = panel ? panel.offsetLeft + panel.offsetWidth : 0;
    if (bounds.getSouthWest().equals(bounds.getNorthEast())) {
      map.setCenter(bounds.getSouthWest());
    } else {
      map.setBounds(bounds, MAP_TOP_PADDING, MAP_MARGIN, MAP_MARGIN, panelRight + MAP_MARGIN);
    }
    fittedRoute.current = { map, routeId };
  }, [map, routeId, points, detailsPanelRef]);
}
