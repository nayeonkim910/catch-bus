import { Link } from 'react-router';
import { StationSearch } from '@features/search/StationSearch';
import { useSelectStation } from '@features/selection/useSelectStation';

export function AppHeader() {
  const selectStation = useSelectStation();
  return (
    <header className="relative z-40 flex h-(--header-h) justify-between gap-2 border-b-2 border-border p-2 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:block lg:h-0 lg:border-0 lg:p-0">
      <div className="flex lg:contents">
        <Link
          className="flex self-stretch items-center px-3.5 text-xl font-extrabold tracking-[-1.2px] text-foreground no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-4.5 sm:text-[21px] lg:hidden"
          to="/"
          aria-label="Catch Bus 홈"
        >
          <span className="hidden sm:inline">Catch&nbsp;</span>
          <span className="text-primary">Bus</span>
        </Link>

        <StationSearch onSelect={selectStation} floating />
      </div>
    </header>
  );
}
