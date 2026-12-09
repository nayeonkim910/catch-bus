import { Skeleton } from '@shared/components/ui/Skeleton';

export function ArrivalListSkeleton() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">버스 도착 정보 로딩 중</span>
      {[0, 1].map((slot) => (
        <div
          key={slot}
          aria-hidden
          className="space-y-2 rounded-xl border-2 border-border bg-card p-4 shadow-sm"
        >
          <div className="flex h-8 items-center gap-2">
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-8 w-full rounded-lg bg-muted" />
          <Skeleton className="h-8 w-full rounded-lg bg-muted" />
          <div className="flex h-7 items-center">
            <Skeleton className="h-3 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}
