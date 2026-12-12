import type { UseQueryResult } from '@tanstack/react-query';
import { useOutletContext } from 'react-router';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shared/components/ui/Tabs';
import type { BusStation } from '@shared/types/bus';
import { FavoritesTab } from './FavoritesTab';
import { StationTab } from './StationTab';

export type DetailsOutletContext = {
  isDesktop: boolean;
  stationQuery: UseQueryResult<BusStation> | null;
};

export function DetailsContent() {
  const { isDesktop, stationQuery } = useOutletContext<DetailsOutletContext>();
  if (isDesktop) return <StationTab query={stationQuery} />;

  return (
    <Tabs defaultValue="station-detail" className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-border/70 px-4 py-3 sm:px-5">
        <TabsList>
          <TabsTrigger value="station-detail">버스 상세</TabsTrigger>
          <TabsTrigger value="favorites">즐겨찾기</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="station-detail" className="flex min-h-0 flex-1 flex-col">
        <StationTab query={stationQuery} />
      </TabsContent>
      <TabsContent value="favorites" className="flex min-h-0 flex-1 flex-col">
        <FavoritesTab />
      </TabsContent>
    </Tabs>
  );
}
