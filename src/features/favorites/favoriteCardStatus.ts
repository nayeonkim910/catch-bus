import type { FavoriteArrivalEntry } from './useFavoriteArrivals';

export function getFavoriteStatusLabel({
  isLoading,
  isError,
}: Pick<FavoriteArrivalEntry, 'isLoading' | 'isError'>): string {
  if (isError) return '도착 정보를 확인할 수 없어요';
  return isLoading ? '도착 정보 확인 중…' : '도착 정보 없음';
}
