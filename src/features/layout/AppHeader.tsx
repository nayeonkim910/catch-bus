import { SearchPanel } from '@features/search/SearchPanel';

export function AppHeader() {
  return (
    <header className="relative z-30 flex h-(--header-h) items-center px-2 lg:pointer-events-none lg:absolute lg:top-4 lg:left-4 lg:h-auto lg:p-0">
      <SearchPanel />
    </header>
  );
}
