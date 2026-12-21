import { useCallback } from 'react';
import type { BusArrival, BusStation } from '@shared/types/bus';
import { getFavoriteId } from './favorite';
import { useFavoritesStore } from './favoritesStore';
import type { FavoritesApi } from './types';

// 현재는 비로그인 사용자의 즐겨찾기를 localStorage에 저장한다.
// 로그인 기능 추가 시 FavoritesApi 계약을 유지하면서 저장 방식을 분리한다.
export function useFavorites(): FavoritesApi {
  const favorites = useFavoritesStore((state) => state.favorites);
  const add = useFavoritesStore((state) => state.add);
  const remove = useFavoritesStore((state) => state.remove);

  const isFavorite = useCallback(
    (stationId: string, routeId: string) => {
      const id = getFavoriteId(stationId, routeId);
      return favorites.some((favorite) => favorite.id === id);
    },
    [favorites],
  );
  const toggle = useCallback(
    (station: BusStation, arrival: BusArrival) => {
      if (isFavorite(station.id, arrival.routeId)) {
        remove(getFavoriteId(station.id, arrival.routeId));
      } else {
        add(station, arrival);
      }
    },
    [isFavorite, add, remove],
  );

  return { favorites, isFavorite, toggle, remove };
}
