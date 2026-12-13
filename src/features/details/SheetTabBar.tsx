import { MapPin } from 'lucide-react';
import { FavoritesLabel } from '@features/favorites/FavoritesLabel';
import { TabsList, TabsTrigger } from '@shared/components/ui/Tabs';

const tabTriggerClass = `
  relative h-8 gap-1.5 rounded-[7px] p-0 text-[13px] duration-[120ms] ease-out
  active:bg-muted-hover after:absolute after:inset-x-0 after:-inset-y-1.5
  data-[state=inactive]:hover:bg-card/65 dark:data-[state=inactive]:hover:bg-border/60
  dark:data-[state=active]:inset-ring dark:data-[state=active]:inset-ring-border-strong
`;

export function SheetTabBar({ favoriteCount }: { favoriteCount: number }) {
  return (
    <TabsList aria-label="지도 정보" className="my-0.5 grid h-10 w-full grid-cols-2 rounded-[10px]">
      <TabsTrigger value="station" className={tabTriggerClass}>
        <MapPin aria-hidden size={16} />
        정류장
      </TabsTrigger>
      <TabsTrigger
        value="favorites"
        aria-label={`즐겨찾기 ${favoriteCount}개`}
        className={tabTriggerClass}
      >
        <FavoritesLabel count={favoriteCount} />
      </TabsTrigger>
    </TabsList>
  );
}
