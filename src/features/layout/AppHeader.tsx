import type { ReactNode } from 'react';

export function AppHeader({ children }: { children: ReactNode }) {
  return (
    <header className="relative z-30 flex h-(--header-h) items-center px-2 lg:pointer-events-none lg:absolute lg:top-4 lg:left-4 lg:h-auto lg:gap-1.5 lg:p-0">
      {children}
    </header>
  );
}
